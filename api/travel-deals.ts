const json = (res: any, status: number, data: any) => res.status(status).setHeader('Content-Type', 'application/json').json(data);
const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const get = (value: any) => typeof value === 'string' ? value : '';
const params = (engine: string, key: string) => new URLSearchParams({ engine, api_key: key, gl: 'br', hl: 'pt-br', currency: 'BRL' });

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Método não permitido.' });
  const key = process.env.SERPAPI_KEY;
  if (!key) return json(res, 503, { error: 'As pesquisas estão preparadas, mas falta configurar a chave SERPAPI_KEY no ambiente do servidor. A chave deve ficar somente na Vercel, nunca no navegador ou no GitHub.' });
  const body = req.body || {};
  const kind = body.kind === 'hotels' ? 'hotels' : body.kind === 'flights' ? 'flights' : '';
  const destination = get(body.destination).trim();
  const adults = Math.max(1, Math.min(6, Number(body.adults) || 1));
  if (!kind || !destination) return json(res, 400, { error: 'Informe o tipo de pesquisa e o destino.' });

  const base = 'https://serpapi.com/search.json';
  try {
    if (kind === 'flights') {
      const origin = get(body.origin).toUpperCase().trim();
      const arrivalId = get(body.arrivalId).toUpperCase().trim();
      const outbound = get(body.outbound);
      const returnDate = get(body.returnDate);
      if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(arrivalId) || !validDate(outbound) || !validDate(returnDate) || returnDate <= outbound) return json(res, 400, { error: 'Informe aeroportos IATA válidos e datas de ida e volta.' });
      const fp = params('google_flights', key);
      fp.set('departure_id', origin); fp.set('arrival_id', arrivalId); fp.set('outbound_date', outbound); fp.set('return_date', returnDate); fp.set('type', '1'); fp.set('adults', String(adults));
      const response = await fetch(base + '?' + fp.toString());
      if (!response.ok) throw new Error('Não foi possível consultar as tarifas aéreas agora.');
      const flightData = await response.json();
      if (flightData.error) throw new Error(flightData.error);
      const googleFlightsUrl = flightData.search_metadata?.google_flights_url || 'https://www.google.com/travel/flights';
      const allFlights = [...(flightData.best_flights || []), ...(flightData.other_flights || [])];
      let flights = allFlights.slice(0, 5).map((f: any) => {
        const legs = f.flights || [], first = legs[0] || {}, last = legs[legs.length - 1] || {};
        return { price: Number(f.price) || 0, airlines: [...new Set(legs.map((x: any) => x.airline).filter(Boolean))].join(' · '), duration: Number(f.total_duration) || 0, stops: (f.layovers || []).length === 0 ? 'Direto' : (f.layovers || []).length + ' conexão(ões)', depart: first.departure_airport?.time || '', arrive: last.arrival_airport?.time || '', bookingToken: f.booking_token || null, link: googleFlightsUrl };
      }).filter((f: any) => f.price > 0).sort((a: any, b: any) => a.price - b.price);
      flights = await Promise.all(flights.map(async (f: any) => {
        if (!f.bookingToken) return { ...f, supplier: 'Google Flights' };
        try {
          const bp = params('google_flights', key); bp.set('booking_token', f.bookingToken);
          const br = await fetch(base + '?' + bp.toString()); const bd = await br.json();
          const options = (bd.booking_options || []).map((o: any) => o.together || o).filter((o: any) => o.booking_request?.url && o.booking_request?.post_data).sort((a: any, b: any) => (Number(a.price) || Infinity) - (Number(b.price) || Infinity));
          const best = options[0];
          if (!best) return { ...f, supplier: 'Google Flights' };
          const payload = Buffer.from(JSON.stringify({ url: best.booking_request.url, postData: best.booking_request.post_data, fallback: googleFlightsUrl })).toString('base64url');
          return { ...f, price: Number(best.price) || f.price, supplier: best.book_with || f.airlines, link: '/api/flight-book?payload=' + payload };
        } catch { return { ...f, supplier: 'Google Flights' }; }
      }));
      return json(res, 200, { flights, checkedAt: new Date().toISOString(), googleFlightsUrl });
    }

    const checkIn = get(body.checkIn), checkOut = get(body.checkOut);
    if (!validDate(checkIn) || !validDate(checkOut) || checkOut <= checkIn) return json(res, 400, { error: 'Informe datas válidas de check-in e check-out.' });
    const hp = params('google_hotels', key);
    hp.set('q', destination); hp.set('check_in_date', checkIn); hp.set('check_out_date', checkOut); hp.set('adults', String(adults));
    const response = await fetch(base + '?' + hp.toString());
    if (!response.ok) throw new Error('Não foi possível consultar as hospedagens agora.');
    const hotelData = await response.json();
    if (hotelData.error) throw new Error(hotelData.error);
    const hotels = (hotelData.properties || []).slice(0, 12).map((h: any) => {
      const price = h.total_rate?.after_taxes_fees || h.total_rate?.display_price || h.rate_per_night?.display_price || h.price || 'Consulte';
      const source = h.prices?.[0]?.source || h.source || '';
      const link = h.prices?.[0]?.link || h.link || h.serpapi_property_details_link || 'https://www.google.com/travel/hotels';
      return { name: h.name || 'Hospedagem', price: String(price), nightly: h.rate_per_night?.display_price || '', rating: h.overall_rating ? String(h.overall_rating) : '', source, image: h.thumbnail || '', link };
    });
    return json(res, 200, { hotels, checkedAt: new Date().toISOString() });
  } catch (error) {
    return json(res, 502, { error: error instanceof Error ? error.message : 'Erro ao pesquisar ofertas.' });
  }
}
