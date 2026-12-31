import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Icon } from './components/Icon.jsx';
import { makeExport } from './lib/export.js';
import './styles.css';

const DEMO = [
  'U62011KA2022PTC123456', 'L27100MH2010PLC654321',
  'U74999DL2020OPC112233', 'AAA-1234', 'AAB-5678',
  'U62011XX2022PTC123456', 'U62011KA2099PTC123456', 'AAA-1234',
].join('\n');
const PAGE_SIZE = 20;
const guideParts = [
  ['L / U', 'Listing status', 'Listed or unlisted'],
  ['62011', 'Industry code', '5-digit activity code'],
  ['KA', 'State code', 'Registered state code'],
  ['2022', 'Year', 'Incorporation year'],
  ['PTC', 'Company type', 'Private limited'],
  ['123456', 'Registration', '6-digit sequence'],
];

function Brand() {
  return <div className="brand" aria-label="FileSure Tools">
    <span className="brand-mark"><svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M9 9.5 18 6l9 3.5v8.3c0 5.5-3.9 9.2-9 12-5.1-2.8-9-6.5-9-12V9.5Z" stroke="white" strokeWidth="2.3" strokeLinejoin="round"/>
      <path d="m13.5 17.5 3.1 3.1 6-7" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg></span>
    <span className="brand-name">FileSure<span className="brand-dot">.</span></span>
  </div>;
}

function Guide({ mode, setMode }) {
  return <section className="panel guide-panel" id="format-guide" aria-labelledby="guide-title">
    <div className="guide-heading">
      <span className="icon-box"><Icon name="book" /></span>
      <div><div className="eyebrow small">REFERENCE</div><h2 id="guide-title">Format guide</h2></div>
    </div>
    <div className="tabs" role="tablist" aria-label="Identifier format">
      {['CIN', 'LLPIN'].map((item) => <button key={item} role="tab" aria-selected={mode === item}
        className={mode === item ? 'selected' : ''} onClick={() => setMode(item)}>{item}</button>)}
    </div>
    {mode === 'CIN' ? <>
      <div className="code-preview" aria-label="Example CIN U62011KA2022PTC123456">
        {['U', '62011', 'KA', '2022', 'PTC', '123456'].map((part, i) => <span key={i} className={'part part-' + i}>{part}</span>)}
      </div>
      <div className="guide-list">{guideParts.map(([code, label, description], i) =>
        <div className="guide-row" key={code}><span className={'guide-dot part-' + i}></span>
          <span className="guide-label">{label}</span><span className="guide-value">{description}</span></div>
      )}</div>
    </> : <>
      <div className="code-preview"><span className="part part-1">AAA</span><span className="part part-0">-</span><span className="part part-5">1234</span></div>
      <div className="guide-list">
        <div className="guide-row"><span className="guide-dot part-1"></span><span className="guide-label">Prefix</span><span className="guide-value">3 letters</span></div>
        <div className="guide-row"><span className="guide-dot part-0"></span><span className="guide-label">Separator</span><span className="guide-value">Hyphen</span></div>
        <div className="guide-row"><span className="guide-dot part-5"></span><span className="guide-label">Sequence</span><span className="guide-value">4 digits</span></div>
      </div>
      <p className="guide-note">An LLPIN does not encode the state, year or listing status.</p>
    </>}
    <a className="source-link" href="https://mca.gov.in/content/mca/global/en/mca/fo-llp-services/findCinFinalSingleCom.html" target="_blank" rel="noreferrer">
      MCA lookup <Icon name="external" size={14} />
    </a>
  </section>;
}

function Status({ valid }) {
  return <span className={'status ' + (valid ? 'valid' : 'invalid')}><span className="status-dot"></span>{valid ? 'Valid format' : 'Invalid format'}</span>;
}

function ResultsTable({ rows }) {
  return <>
    <div className="table-wrap">
      <table>
        <thead><tr><th>Identifier</th><th>Format status</th><th>Entity</th><th>Listing</th><th>State</th><th>Year</th><th>Company type</th><th>Details</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.identifier}>
          <td><span className="identifier">{row.identifier}</span>{row.count > 1 && <span className="repeat">×{row.count}</span>}</td>
          <td><Status valid={row.valid}/></td><td>{row.entity || '—'}</td><td>{row.listing || (row.valid ? 'Not encoded' : '—')}</td>
          <td>{row.state || (row.valid ? 'Not encoded' : '—')}</td><td>{row.year || (row.valid ? 'Not encoded' : '—')}</td><td>{row.companyType || (row.valid ? 'Not encoded' : '—')}</td>
          <td className="detail-cell">{row.valid ? 'Format only' : row.errors.join(' ')}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <div className="mobile-results">{rows.map((row) => <article className="mobile-row" key={row.identifier}>
      <div className="mobile-row-head"><span className="identifier">{row.identifier}</span><Status valid={row.valid}/></div>
      {row.count > 1 && <p className="muted">Repeated {row.count} times</p>}
      {row.valid ? <dl>{[['Entity', row.entity], ['Listing', row.listing], ['State', row.state], ['Year', row.year], ['Type', row.companyType]].map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd>{value || 'Not encoded'}</dd></div>)}</dl> :
        <p className="error-text">{row.errors.join(' ')}</p>}
    </article>)}</div>
  </>;
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(text); return; } catch { /* use fallback */ }
  }
  const field = document.createElement('textarea');
  field.value = text;
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.appendChild(field);
  field.select();
  const copied = document.execCommand('copy');
  field.remove();
  if (!copied) throw new Error('Clipboard unavailable. Use CSV export instead.');
}

function App() {
  const inputRef = useRef(null);
  const workerRef = useRef(null);
  const snapshot = useRef('');
  const [mode, setMode] = useState('CIN');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [stale, setStale] = useState(false);
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => () => workerRef.current?.terminate(), []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 3500);
    return () => clearTimeout(timer);
  }, [message]);
  const filtered = useMemo(() => {
    if (!data) return [];
    const needle = query.trim().toLowerCase();
    return data.rows.filter((row) => (filter === 'All' || (filter === 'Valid' ? row.valid : !row.valid)) &&
      (!needle || [row.identifier, row.state, row.companyType, row.entity, ...row.errors].some((v) => v?.toLowerCase().includes(needle))));
  }, [data, filter, query]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function resetFilters() { setFilter('All'); setQuery(''); setPage(1); }
  function validate() {
    const text = inputRef.current.value;
    if (!text.trim()) { setError('Enter at least one CIN or LLPIN to validate.'); inputRef.current.focus(); return; }
    workerRef.current?.terminate();
    setError(''); setLoading(true);
    const worker = new Worker(new URL('./validation.worker.js', import.meta.url), { type: 'module' });
    workerRef.current = worker;
    worker.onmessage = ({ data: response }) => {
      worker.terminate(); workerRef.current = null; setLoading(false);
      if (response.type === 'error') { setError(response.message); return; }
      snapshot.current = text;
      setData({ rows: response.rows, summary: response.summary });
      setStale(inputRef.current.value !== text);
      resetFilters();
      setMessage('Validation complete');
    };
    worker.onerror = () => {
      worker.terminate(); workerRef.current = null; setLoading(false);
      setError('Validation could not finish. Please try again.');
    };
    worker.postMessage({ text });
  }
  function clear() {
    workerRef.current?.terminate(); workerRef.current = null;
    inputRef.current.value = ''; snapshot.current = '';
    setData(null); setLoading(false); setError(''); setStale(false); resetFilters();
    inputRef.current.focus();
  }
  function example() {
    workerRef.current?.terminate(); workerRef.current = null; setLoading(false);
    inputRef.current.value = DEMO; setError(''); setStale(Boolean(data) && DEMO !== snapshot.current);
    inputRef.current.focus();
    setMessage('Example loaded. Select Validate identifiers to run it.');
  }
  async function copy() {
    try { await copyText(makeExport(data.rows, '\t')); setMessage('Results copied to clipboard'); }
    catch (e) { setMessage(e.message); }
  }
  function download() {
    const url = URL.createObjectURL(new Blob(['\uFEFF', makeExport(data.rows)], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'cin-llpin-results.csv'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage('CSV export prepared');
  }
  return <>
    <header className="topbar"><div className="topbar-inner">
      <div className="brand-group"><Brand/><span className="divider"></span><span className="workspace-label">Compliance tools</span></div>
      <a className="nav-guide" href="#format-guide"><Icon name="book" size={17}/> Format guide</a>
    </div></header>
    <main className="container">
      <div className="hero">
        <div className="eyebrow"><span className="eyebrow-line"></span> COMPLIANCE WORKSPACE</div>
        <h1>CIN &amp; LLPIN Checker</h1>
        <p>Validate and decode Indian company and LLP identifiers in bulk.</p>
        <p className="format-disclaimer"><Icon name="info" size={15}/> Format checks only. Confirm registration and status with MCA.</p>
        <div className="privacy"><Icon name="shield" size={16}/> Processed in your browser</div>
      </div>
      <div className="workspace-grid">
        <section className="panel input-panel" aria-labelledby="input-title">
          <div className="panel-heading"><div className="heading-group">
            <span className="icon-box"><Icon name="file"/></span>
            <div><h2 id="input-title">Batch input</h2><p className="subtext">Paste identifiers, one per line.</p></div>
          </div><button className="text-button" onClick={example} disabled={loading}><Icon name="spark" size={16}/> Load example</button></div>
          <label className="input-label" htmlFor="identifiers">CIN / LLPIN list</label>
          <textarea id="identifiers" ref={inputRef} spellCheck="false" autoCapitalize="characters"
            placeholder={'U62011KA2022PTC123456\nAAA-1234\nL27100MH2010PLC654321'}
            onChange={() => { setError(''); setStale(Boolean(data) && inputRef.current.value !== snapshot.current); }}
            onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !loading) { e.preventDefault(); validate(); } }}
            aria-describedby="input-help" />
          <p className="input-help" id="input-help"><Icon name="info" size={15}/> Blank lines are ignored. Duplicate identifiers are grouped.</p>
          {error && <p className="error-text" role="alert">{error}</p>}
          <div className="input-actions">
            <button className="primary-button" onClick={validate} disabled={loading}>
              {loading ? <span className="spinner"/> : <Icon name="scan" size={19}/>}
              {loading ? 'Validating…' : 'Validate identifiers'}
            </button>
            <button className="secondary-button" onClick={clear}><Icon name="trash" size={17}/> Clear</button>
            <span className="shortcut">Ctrl + Enter</span>
          </div>
        </section>
        <Guide mode={mode} setMode={setMode}/>
      </div>
      <section className="panel results-panel" aria-labelledby="results-title">
        <div className="results-heading"><div className="heading-group">
          <span className="icon-box"><Icon name="table"/></span>
          <div><h2 id="results-title">Validation results</h2><p className="subtext">Review and export your batch results.</p></div>
        </div><div className="result-actions">
          <button className="secondary-button" onClick={copy} disabled={!data?.rows.length}><Icon name="copy" size={16}/> Copy</button>
          <button className="secondary-button" onClick={download} disabled={!data?.rows.length}><Icon name="download" size={16}/> Export CSV</button>
        </div></div>
        <div className="stats">
          {[['Total identifiers', data?.summary.total ?? 0, 'total'], ['Valid format', data?.summary.valid ?? 0, 'good'], ['Invalid format', data?.summary.invalid ?? 0, 'bad']].map(([label, value, tone]) =>
            <div className={'stat ' + tone} key={tone}><span className="stat-label"><span className="stat-dot"></span>{label}</span><strong>{value.toLocaleString()}</strong></div>)}
        </div>
        {data && <div className="result-tools">
          <div className="filter-tabs">{['All', 'Valid', 'Invalid'].map((item) => <button key={item} className={filter === item ? 'selected' : ''}
            onClick={() => { setFilter(item); setPage(1); }}>{item}</button>)}</div>
          <label className="search-box"><Icon name="search" size={17}/><input aria-label="Search results" placeholder="Search results" value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}/></label>
        </div>}
        {stale && <p className="stale-note"><Icon name="info" size={16}/> Input changed. Validate again to update these results.</p>}
        {data?.summary.duplicates > 0 && <p className="duplicate-note">{data.summary.entries.toLocaleString()} nonblank lines · {data.summary.duplicates.toLocaleString()} duplicate occurrences grouped</p>}
        {!data ? <div className="empty-state">
          <div className="empty-icon"><Icon name="layers" size={27}/></div>
          <h3>No results yet</h3><p>Validate a batch to see the decoded details here.</p>
        </div> : filtered.length === 0 ? <div className="empty-state"><h3>No matching results</h3><p>Change the filter or search to see more results.</p></div> :
          <><ResultsTable rows={visible}/>
            <div className="pagination"><span>Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length.toLocaleString()}</span>
              <div><button className="secondary-button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
                <button className="secondary-button" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>Next</button></div></div>
          </>}
      </section>
      <footer><Icon name="shield" size={17}/><span>Format checks do not confirm registration or active status. Verify records with the <a href="https://www.mca.gov.in/" target="_blank" rel="noreferrer">Ministry of Corporate Affairs</a>.</span></footer>
    </main>
    {message && <div className="toast" role="status">{message}</div>}
  </>;
}

createRoot(document.getElementById('root')).render(<App/>);
