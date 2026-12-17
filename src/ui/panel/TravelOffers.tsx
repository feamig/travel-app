import { useMemo, useState } from 'react';
import { CalendarDays, Plane, Hotel, Search, ExternalLink, RefreshCw, Users, Clock3 } from 'lucide-react';

type Flight = { price: number; airlines: string; supplier?: string; duration: number; stops: string; depart: string; arrive: string; link: string };
type HotelOffer = { name: string; price: string; nightly: string; rating: string; source: string; image: string; link: string };
type FlightResult = { flights: Flight[]; checkedAt: string; googleFlightsUrl: string };
type HotelResult = { hotels: HotelOffer[]; checkedAt: string };
const dateOffset = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const money = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(v);

function useOfferSearch<T>(kind: 'flights' | 'hotels', payload: Record<string, unknown>) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<T | null>(null);
  const search = async () => {
    setLoading(true); setError(''); setResult(null);
    try {
      const response = await fetch('/api/travel-deals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, kind }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível consultar ofertas agora.');
      setResult(data as T);
    } catch (e) { setError(e instanceof Error ? e.message : 'Falha na pesquisa. Tente novamente.'); }
    finally { setLoading(false); }
  };
  return { loading, error, result, search };
}

function SearchButton({ loading, disabled, onClick }: { loading: boolean; disabled?: boolean; onClick: () => void }) {
  return <button className="travel-search-button" disabled={disabled || loading} onClick={onClick}>{loading ? <RefreshCw size={15} className="spin" /> : <Search size={15} />} {loading ? 'Pesquisando na internet…' : 'Pesquisar preços'}</button>;
}

export function TravelOffers({ destination, arrivalId, originLabel }: { destination: string; arrivalId: string; originLabel: string }) {
  const [origin, setOrigin] = useState('GRU');
  const [outbound, setOutbound] = useState(dateOffset(45));
  const [back, setBack] = useState(dateOffset(52));
  const [adults, setAdults] = useState('1');
  const [checkIn, setCheckIn] = useState(dateOffset(45));
  const [checkOut, setCheckOut] = useState(dateOffset(48));
  const [guests, setGuests] = useState('2');
  const flightsValid = useMemo(() => /^[A-Z]{3}$/.test(origin.trim().toUpperCase()) && Boolean(outbound) && back > outbound, [origin, outbound, back]);
  const hotelsValid = Boolean(checkIn) && checkOut > checkIn;
  const flightSearch = useOfferSearch<FlightResult>('flights', { origin: origin.trim().toUpperCase(), arrivalId, destination, outbound, returnDate: back, adults: Number(adults) });
  const hotelSearch = useOfferSearch<HotelResult>('hotels', { destination, checkIn, checkOut, adults: Number(guests) });

  return <section className="travel-comparison">
    <header className="travel-comparison-intro"><span>PLANEJAMENTO INTELIGENTE</span><h3>Compare antes de viajar</h3><p>Pesquisas independentes de preços públicos na internet. Você escolhe e compra diretamente com o fornecedor.</p></header>
    <section className="travel-agent travel-widget flight-widget">
      <div className="travel-agent-heading"><div><span className="travel-agent-kicker">COMPARADOR 01</span><b><Plane size={17}/> Passagens aéreas</b><small>Compare tarifas, companhias e vendedores.</small></div><span className="agent-mark"><Plane size={17}/></span></div>
      <div className="travel-search-fields">
        <label><span>Origem · aeroporto</span><input value={origin} onChange={e => setOrigin(e.target.value.toUpperCase())} maxLength={3} placeholder="GRU" /></label>
        <label><span>Destino · aeroporto</span><input value={arrivalId} readOnly aria-label="Aeroporto de destino" /></label>
        <label><span><CalendarDays size={12}/> Ida</span><input type="date" value={outbound} min={dateOffset(1)} onChange={e => setOutbound(e.target.value)} /></label>
        <label><span><CalendarDays size={12}/> Volta</span><input type="date" value={back} min={outbound} onChange={e => setBack(e.target.value)} /></label>
        <label><span><Users size={12}/> Passageiros</span><select value={adults} onChange={e => setAdults(e.target.value)}>{[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} {n === 1 ? 'adulto' : 'adultos'}</option>)}</select></label>
        <SearchButton loading={flightSearch.loading} disabled={!flightsValid} onClick={flightSearch.search}/>
      </div>
      <p className="travel-origin-hint">Origem sugerida: {originLabel}. Destino selecionado: {destination}.</p>
      {flightSearch.error && <div className="travel-agent-error">{flightSearch.error}</div>}
      {flightSearch.result && <div className="travel-results">
        <div className="travel-results-top"><b>Passagens encontradas ({flightSearch.result.flights.length})</b><small><Clock3 size={12}/> Atualizado em {new Date(flightSearch.result.checkedAt).toLocaleString('pt-BR')}</small></div>
        {flightSearch.result.flights.length ? flightSearch.result.flights.map((f, i) => <article className="deal-card" key={i}><div className="deal-main"><b>{f.airlines || 'Companhia aérea'}</b><small>{f.depart} → {f.arrive} · {f.stops}</small><small>Vendido por: {f.supplier || f.airlines}</small><small>{Math.floor(f.duration / 60)}h {f.duration % 60}min · ida e volta</small></div><div className="deal-buy"><strong>{money(f.price)}</strong><a href={f.link || flightSearch.result!.googleFlightsUrl} target="_blank" rel="noreferrer">Comprar <ExternalLink size={12}/></a></div></article>) : <p className="no-deals">Nenhuma tarifa encontrada. Experimente outras datas ou aeroportos.</p>}
        <p className="travel-agent-footnote">Tarifas consultadas agora. O preço final, bagagem e disponibilidade são confirmados pelo vendedor antes do pagamento.</p>
      </div>}
    </section>

    <section className="travel-agent travel-widget hotel-widget">
      <div className="travel-agent-heading"><div><span className="travel-agent-kicker">COMPARADOR 02</span><b><Hotel size={17}/> Hotéis e hospedagens</b><small>Encontre acomodações e compare diárias.</small></div><span className="agent-mark"><Hotel size={17}/></span></div>
      <div className="travel-search-fields hotel-search-fields">
        <label className="hotel-destination"><span>Destino</span><input value={destination} readOnly /></label>
        <label><span><CalendarDays size={12}/> Check-in</span><input type="date" value={checkIn} min={dateOffset(1)} onChange={e => setCheckIn(e.target.value)} /></label>
        <label><span><CalendarDays size={12}/> Check-out</span><input type="date" value={checkOut} min={checkIn} onChange={e => setCheckOut(e.target.value)} /></label>
        <label><span><Users size={12}/> Hóspedes</span><select value={guests} onChange={e => setGuests(e.target.value)}>{[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} {n === 1 ? 'hóspede' : 'hóspedes'}</option>)}</select></label>
        <SearchButton loading={hotelSearch.loading} disabled={!hotelsValid} onClick={hotelSearch.search}/>
      </div>
      {hotelSearch.error && <div className="travel-agent-error">{hotelSearch.error}</div>}
      {hotelSearch.result && <div className="travel-results">
        <div className="travel-results-top"><b>Hospedagens encontradas ({hotelSearch.result.hotels.length})</b><small><Clock3 size={12}/> Atualizado em {new Date(hotelSearch.result.checkedAt).toLocaleString('pt-BR')}</small></div>
        {hotelSearch.result.hotels.length ? hotelSearch.result.hotels.map((h, i) => <article className="deal-card hotel-deal" key={i}>{h.image && <img src={h.image} alt="" loading="lazy"/>}<div className="deal-main"><b>{h.name}</b><small>{h.source || 'Fornecedor listado' }{h.rating ? ' · ★ ' + h.rating : ''}</small><small>{h.nightly || 'Valor por diária'} · total da estadia: {h.price}</small></div><div className="deal-buy"><strong>{h.price}</strong><a href={h.link || 'https://www.google.com/travel/hotels'} target="_blank" rel="noreferrer">Reservar <ExternalLink size={12}/></a></div></article>) : <p className="no-deals">Nenhuma hospedagem encontrada para esse período.</p>}
        <p className="travel-agent-footnote">Valores consultados na internet no momento da pesquisa. Taxas, condições e disponibilidade devem ser confirmadas no fornecedor.</p>
      </div>}
    </section>
    <p className="travel-comparison-disclaimer">O Travels facilita a comparação. A compra e a reserva são concluídas diretamente com as empresas responsáveis pelas ofertas.</p>
  </section>;
}
