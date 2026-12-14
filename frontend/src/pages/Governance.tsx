import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.';
import { supabase } from '../lib/supabase';

type Row = Record<string, any>;
type Field = [string,string,string?];
type Config = {table:string; title:string; fields:Field[]; flag?:string};
export const configs: Record<string,Config> = {
 services:{table:'services',title:'Village Services',flag:'is_active',fields:[['title','Title'],['category','Category'],['description','Description','textarea'],['eligibility','Eligibility','textarea'],['required_documents','Required documents (one per line)','list'],['official_link','Official link','url']]},
 events:{table:'events',title:'Village Events',flag:'is_published',fields:[['title','Title'],['description','Description','textarea'],['location','Location'],['event_date','Event date','datetime-local'],['image_url','Image URL','url']]},
 jobs:{table:'jobs',title:'Job Opportunities',flag:'is_active',fields:[['title','Title'],['organization','Organization'],['location','Location'],['employment_type','Employment type'],['description','Description','textarea'],['deadline','Deadline','datetime-local'],['application_url','Application link','url']]},
 village:{table:'village_info',title:'Village Information',fields:[['village_name','Village name'],['district','District'],['state','State'],['population','Population','number'],['description','Description','textarea'],['gram_panchayat_name','Gram Panchayat'],['sarpanch_name','Sarpanch'],['contact_number','Contact number'],['email','Email','email'],['address','Address','textarea']]},
 polls:{table:'polls',title:'Village Polls',flag:'is_published',fields:[['question','Question'],['description','Description','textarea'],['options','Options (one per line)','list'],['start_date','Start date','datetime-local'],['end_date','End date','datetime-local']]}
};
const required = ['title','category','question','village_name','event_date','options','start_date'];
function msg(e:unknown){return (e as {message?:string})?.message || 'Request failed';}
function localDate(v:string){const d=new Date(v);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
function safeUrl(v:string){try {const u=new URL(v);return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}}
function useRows(table:string,flag?:string,own=false){const [rows,setRows]=useState<Row[]>([]);const [error,setError]=useState('');const [loading,setLoading]=useState(true);async function load(){setLoading(true);setError('');try{let q=supabase.from(table).select('*');if(flag)q=q.eq(flag,true);if(own){const {data,error}=await supabase.auth.getUser();if(error||!data.user)throw new Error('Please log in first.');q=q.eq('user_id',data.user.id);}const {data,error}=await q.order(table==='village_info'?'updated_at':'created_at',{ascending:false});if(error)throw error;setRows(data||[]);}catch(e){setRows([]);setError(msg(e));}finally{setLoading(false);}}useEffect(()=>{void load();},[table,flag,own]);return {rows,error,loading,load};}
function Frame({title,admin=false,children}:{title:string;admin?:boolean;children:ReactNode}){return <>{!admin&&<Navbar/>}<section className={admin?"g7 g7-admin":"g7"}><header><small>GRAM SETU</small><h1>{title}</h1></header>{children}</section></>}
function Status({loading,error}:{loading:boolean;error:string}){return <>{loading&&<p>Loading…</p>}{error&&<p role="alert" className="g7-error">{error}</p>}</>}
function Details({row,config}:{row:Row;config:Config}){return <>{config.fields.slice(1).map(([key,label,type])=>{const v=row[key];if(v===null||v===undefined||v==='')return null;return <p key={key}><strong>{label}: </strong>{type==='url'?(safeUrl(v)?<a href={safeUrl(v)!} target="_blank" rel="noreferrer">Open link</a>:'Invalid link'):type==='datetime-local'?new Date(v).toLocaleString('en-IN'):Array.isArray(v)?v.join(', '):String(v)}</p>})}</>}
export function Manage({kind}:{kind:string}){const c=configs[kind];const {rows,error,loading,load}=useRows(c.table);const [form,setForm]=useState<Row>({});const [id,setId]=useState('');const [notice,setNotice]=useState('');const [busy,setBusy]=useState(false);const [search,setSearch]=useState('');function reset(){setId('');setForm({});}function edit(r:Row){setId(r.id);const f:Row={};for(const [k,,t] of c.fields)f[k]=t==='list'?(r[k]||[]).join('\n'):t==='datetime-local'&&r[k]?localDate(r[k]):r[k]??'';if(c.flag)f[c.flag]=r[c.flag];setForm(f);window.scrollTo({top:0,behavior:'smooth'});}async function save(e:FormEvent){e.preventDefault();setBusy(true);setNotice('');try{const payload:Row={};for(const [k,,t] of c.fields){const v=String(form[k]??'').trim();if((required.includes(k)||k==='description'&&['services','jobs'].includes(kind))&&!v)throw new Error('Complete required fields.');payload[k]=t==='list'?[...new Set(v.split('\n').map(s=>s.trim()).filter(Boolean))]:t==='datetime-local'?(v?new Date(v).toISOString():null):t==='number'?(v?Number(v):null):v||null;if(t==='url'&&v&&!safeUrl(v))throw new Error('Use an HTTP or HTTPS URL.');}if(kind==='polls'&&payload.options.length<2)throw new Error('Enter at least two different options.');if(c.flag)payload[c.flag]=!!form[c.flag];if(kind!=='polls')payload.updated_at=new Date().toISOString();if(!id&&kind!=='village'){const {data,error}=await supabase.auth.getUser();if(error||!data.user)throw new Error('Login required');payload.created_by=data.user.id;}const q=id?supabase.from(c.table).update(payload).eq('id',id):supabase.from(c.table).insert(payload);const {error}=await q.select('id').single();if(error)throw error;reset();setNotice('Saved successfully.');await load();}catch(e){setNotice(msg(e));}finally{setBusy(false);}}async function remove(r:Row){if(!confirm('Delete this record? Poll deletion also removes its votes.'))return;setBusy(true);try{const {error}=await supabase.from(c.table).delete().eq('id',r.id).select('id').single();if(error)throw error;reset();setNotice('Deleted.');await load();}catch(e){setNotice(msg(e));}finally{setBusy(false);}}return <Frame title={'Manage '+c.title} admin><div className="g7-summary"><article><small>Total records</small><strong>{loading?"…":error?"—":rows.length}</strong></article>{c.flag&&<><article><small>Visible to citizens</small><strong>{loading?"…":error?"—":rows.filter(r=>r[c.flag!]).length}</strong></article><article><small>Hidden</small><strong>{loading?"…":error?"—":rows.filter(r=>!r[c.flag!]).length}</strong></article></>}</div><form className="g7-card g7-form" onSubmit={save}><h2>{id?'Edit record':'Create record'}</h2><div className="g7-fields">{c.fields.map(([k,label,t])=><label key={k}>{label}{['textarea','list'].includes(t||'')?<textarea value={form[k]??''} onChange={e=>setForm({...form,[k]:e.target.value})}/>:<input type={t||'text'} min={t==='number'?0:undefined} required={required.includes(k)} value={form[k]??''} onChange={e=>setForm({...form,[k]:e.target.value})}/>}</label>)}</div>{c.flag&&<label className="g7-check"><input type="checkbox" checked={!!form[c.flag]} onChange={e=>setForm({...form,[c.flag!]:e.target.checked})}/> Visible to citizens</label>}<div className="g7-actions"><button disabled={busy}>{busy?"Please wait…":id?"Save changes":"Create record"}</button> <button className="g7-secondary" type="button" onClick={reset} disabled={busy}>Cancel</button></div><p role="status">{notice}</p></form><div className="g7-toolbar"><h2>All records</h2><input aria-label="Search records" placeholder="Search records" value={search} onChange={e=>setSearch(e.target.value)}/><button className="g7-secondary" disabled={loading||busy} onClick={()=>void load()}>Refresh</button></div><Status loading={loading} error={error}/><div className="g7-record-grid">{!loading&&!error&&!rows.filter(r=>JSON.stringify(r).toLowerCase().includes(search.toLowerCase())).length&&<p>No records found.</p>}{rows.filter(r=>JSON.stringify(r).toLowerCase().includes(search.toLowerCase())).map(r=><article className="g7-card g7-record" key={r.id}><h2>{r[c.fields[0][0]]}</h2><Details row={r} config={c}/>{c.flag&&<span className={r[c.flag]?"g7-pill visible":"g7-pill hidden"}>{r[c.flag]?'Visible':'Hidden'}</span>}<div className="g7-actions"><button className="g7-secondary" disabled={busy} onClick={()=>edit(r)}>Edit</button> <button className="g7-danger" disabled={busy} onClick={()=>void remove(r)}>Delete</button></div>{kind==='polls'&&<Results id={r.id} admin/>}</article>)}</div></Frame>}
export function Browse({kind}:{kind:string}){const c=configs[kind];const {rows,error,loading,load}=useRows(c.table,c.flag);const [search,setSearch]=useState('');const filtered=rows.filter(r=>JSON.stringify(r).toLowerCase().includes(search.toLowerCase()));return <Frame title={c.title}><input placeholder="Search" value={search} onChange={e=>setSearch(e.target.value)}/> <button onClick={()=>void load()}>Refresh</button><Status loading={loading} error={error}/>{!loading&&!error&&!filtered.length&&<p>No records found.</p>}<div className="g7-grid">{filtered.map(r=><article className="g7-card" key={r.id}><h2>{r[c.fields[0][0]]}</h2><Details row={r} config={c}/></article>)}</div></Frame>}

function Results({
  id,
  version = 0,
  admin = false,
}: {
  id: string;
  version?: number;
  admin?: boolean;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    void (async () => {
      const { data, error } = await supabase.rpc(
        "g7_poll_results",
        { p_poll_id: id }
      );

      if (active) {
        setRows(data || []);
        setError(error?.message || "");
      }
    })();

    return () => {
      active = false;
    };
  }, [id, version]);

  const total = rows.reduce(
    (sum, row) => sum + Number(row.vote_count || 0),
    0
  );

  return (
    <div className={admin ? "g7-results" : "cu-poll-results"}>
      <h3>Voting Results</h3>

      {error && <p role="alert">{error}</p>}

      {!error && <p>Total votes: {total}</p>}

      {rows.map((row) => {
        const count = Number(row.vote_count || 0);

        const percentage =
          total > 0 ? Math.round((count / total) * 100) : 0;

        return (
          <div key={row.option_text}>
            <p>
              {row.option_text}: {count} vote(s) — {percentage}%
            </p>

            <progress
              aria-label={`${row.option_text} voting percentage`}
              max={100}
              value={percentage}
            />
          </div>
        );
      })}
    </div>
  );
}

export function Polls(){const {rows,error,loading,load}=useRows('polls','is_published');const [choices,setChoices]=useState<Record<string,string>>({});const [votes,setVotes]=useState<Record<string,string>>({});const [notice,setNotice]=useState('');const [busy,setBusy]=useState(false);const [version,setVersion]=useState(0);async function own(){const {data}=await supabase.auth.getUser();if(!data.user)return;const result=await supabase.from('votes').select('poll_id,selected_option').eq('citizen_id',data.user.id);if(result.error){setNotice(result.error.message);return;}setVotes(Object.fromEntries((result.data||[]).map(r=>[r.poll_id,r.selected_option])));}useEffect(()=>{void own();},[]);async function vote(id:string){setBusy(true);setNotice('');try{const {data,error}=await supabase.auth.getUser();if(error||!data.user)throw new Error('Please log in to vote.');const result=await supabase.from('votes').insert({poll_id:id,citizen_id:data.user.id,selected_option:choices[id]});if(result.error)throw result.error;await own();setVersion(v=>v+1);setNotice('Vote recorded.');}catch(e){setNotice(msg(e));}finally{setBusy(false);}}return <Frame title="Village Polls"><button onClick={()=>{void load();void own();setVersion(v=>v+1);}}>Refresh</button><Status loading={loading} error={error}/><p role="status">{notice}</p>{rows.map(r=>{const active=!!r.start_date&&Date.parse(r.start_date)<=Date.now()&&(!r.end_date||Date.parse(r.end_date)>Date.now());return <article className="g7-card" key={r.id}><h2>{r.question}</h2><p>{r.description}</p><p>{active?'Open':'Not open'}</p>{(r.options as string[]).map(o=><label key={o} className="g7-option"><input type="radio" name={r.id} checked={(votes[r.id]||choices[r.id])===o} disabled={!active||!!votes[r.id]||busy} onChange={()=>setChoices({...choices,[r.id]:o})}/>{o}</label>)}<button disabled={!active||!!votes[r.id]||!choices[r.id]||busy} onClick={()=>void vote(r.id)}>{votes[r.id]?'Already voted':'Submit vote'}</button><Results id={r.id} version={version}/></article>})}{!loading&&!rows.length&&<p>No published polls.</p>}</Frame>}
export function Calendar(){const {rows,error,loading}=useRows('events','is_published');const [month,setMonth]=useState(new Date().toISOString().slice(0,7));const [y,m]=month.split('-').map(Number);const days=Array.from({length:new Date(y,m,0).getDate()},(_,i)=>i+1);return <Frame title="Village Calendar"><input type="month" value={month} onChange={e=>setMonth(e.target.value||month)}/><Status loading={loading} error={error}/><div className="g7-calendar">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=><strong key={d}>{d}</strong>)}{Array.from({length:new Date(y,m-1,1).getDay()},(_,i)=><div key={'blank'+i}/>)}{days.map(d=><div key={d}><strong>{d}</strong>{rows.filter(r=>{const date=new Date(r.event_date);return date.getFullYear()===y&&date.getMonth()===m-1&&date.getDate()===d;}).map(r=><p key={r.id}>{r.title}</p>)}</div>)}</div><Link to="/events">View event details</Link></Frame>}
export function Citizens(){const {rows,error,loading,load}=useRows('profiles');const [search,setSearch]=useState('');const filtered=rows.filter(r=>r.role==='citizen'&&`${r.full_name} ${r.email} ${r.village}`.toLowerCase().includes(search.toLowerCase()));return <Frame title="Registered Citizens" admin><div className="g7-summary"><article><small>Registered citizens</small><strong>{loading?"…":error?"—":rows.filter(r=>r.role==="citizen").length}</strong></article></div><div className="g7-toolbar"><h2>Citizen directory</h2><input aria-label="Search citizens" placeholder="Search citizens" value={search} onChange={e=>setSearch(e.target.value)}/><button className="g7-secondary" onClick={()=>void load()} disabled={loading}>Refresh</button></div><Status loading={loading} error={error}/><div className="g7-table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Village</th></tr></thead><tbody>{filtered.map(r=><tr key={r.id}><td>{r.full_name}</td><td>{r.email}</td><td>{r.phone||"—"}</td><td>{r.village||"—"}</td></tr>)}</tbody></table>{!loading&&!error&&!filtered.length&&<p>No citizens found.</p>}</div></Frame>}
export function Notifications(){const {rows,error,loading,load}=useRows('notifications',undefined,true);const [notice,setNotice]=useState('');async function mark(id:string,value:boolean){const {error}=await supabase.from('notifications').update({is_read:value}).eq('id',id).select('id').single();setNotice(error?.message||'Updated.');await load();}return <Frame title="Notifications"><button onClick={()=>void load()}>Refresh</button><Status loading={loading} error={error}/><p role="status">{notice}</p>{rows.map(r=><article className="g7-card" key={r.id}><h2>{r.title} {!r.is_read&&' • New'}</h2><p>{r.message}</p><p>{new Date(r.created_at).toLocaleString('en-IN')}</p><button onClick={()=>void mark(r.id,!r.is_read)}>{r.is_read?'Mark unread':'Mark read'}</button></article>)}{!loading&&!error&&!rows.length&&<p>No notifications.</p>}</Frame>}
export function AdminNotifications(){const [title,setTitle]=useState('');const [message,setMessage]=useState('');const [notice,setNotice]=useState('');const [busy,setBusy]=useState(false);async function send(e:FormEvent){e.preventDefault();if(!confirm('Send to all registered citizens?'))return;setBusy(true);const {data,error}=await supabase.rpc('g7_broadcast',{p_title:title,p_message:message});setNotice(error?.message||`Sent to ${data} citizens.`);if(!error){setTitle('');setMessage('');}setBusy(false);}return <Frame title="Send Notifications" admin><form className="g7-card g7-form" onSubmit={send}><h2>Compose notification</h2><p>Send an important update to all registered citizens.</p><label>Title<input required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Message<textarea required maxLength={2000} value={message} onChange={e=>setMessage(e.target.value)}/></label><button disabled={busy}>{busy?"Sending…":"Send to all citizens"}</button><p role="status">{notice}</p><small>Messages are delivered to citizen notification inboxes.</small></form></Frame>}
export function Stats({admin=false}:{admin?:boolean}){const [counts,setCounts]=useState<Record<string,number>>({});const [error,setError]=useState('');const [loading,setLoading]=useState(true);useEffect(()=>{let active=true;void(async()=>{try{const {data,error}=await supabase.auth.getUser();if(error||!data.user)throw new Error('Login required');const specs=admin?['profiles','complaints','announcements','polls','services','events','jobs']:['complaints','votes','notifications'];const pairs=await Promise.all(specs.map(async t=>{let q=supabase.from(t).select('id',{count:'exact',head:true});if(!admin)q=q.eq(t==='notifications'?'user_id':'citizen_id',data.user!.id);if(t==='profiles')q=q.eq('role','citizen');if(t==='notifications')q=q.eq('is_read',false);const {count,error}=await q;if(error)throw error;return [t,count??0] as const;}));if(active)setCounts(Object.fromEntries(pairs));}catch(e){if(active)setError(msg(e));}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[admin]);return <div className="g7"><Status loading={loading} error={error}/><div className="g7-grid">{Object.entries(counts).map(([t,n])=><article className="g7-card" key={t}><h2>{n}</h2><p>{t==='notifications'?'Unread notifications':t==='profiles'?'Citizens':t}</p></article>)}</div></div>}
export function AdminDashboard(){return <Frame title="Administration Dashboard" admin><Stats admin/><div className="g7-grid">{['complaints','announcements','polls','services','events','jobs','village-info','citizens','notifications'].map(t=><Link className="g7-card" key={t} to={'/admin/'+t}>Manage {t}</Link>)}</div></Frame>}
