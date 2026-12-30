import { useEffect, useState } from 'react'

// Check these points against your university's grading policy
const GRADES = { A: 4, 'A-': 3.67, 'B+': 3.33, B: 3, 'B-': 2.67, 'C+': 2.33, C: 2, 'C-': 1.67, 'D+': 1.33, D: 1, F: 0 }
const KEY = 'gpa-dashboard'

const THEMES = [
  ['Violet', '#5b5bd6', '#127f81'],
  ['Ocean', '#1668b8', '#0f8a7a'],
  ['Rose', '#b93a6b', '#7a4bb0'],
  ['Forest', '#2f7a4d', '#1d6f86'],
]

const newSubject = () => ({ id: Date.now() + Math.random(), name: '', credits: 3, grade: 'A' })

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY))
    if (data && Array.isArray(data.subjects)) return data
  } catch {
    // saved data is missing or broken, so start fresh
  }
  return { subjects: [newSubject()], oldCgpa: '', oldCredits: '', target: '', nextCredits: '' }
}

export default function App() {
  const [data, setData] = useState(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data))
    } catch {
      // saving is optional
    }
  }, [data])

  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const theme = THEMES[data.theme] ? data.theme : 0
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening'

  const set = (key, value) => setData((d) => ({ ...d, [key]: value }))
  const edit = (id, key, value) =>
    set('subjects', data.subjects.map((s) => (s.id === id ? { ...s, [key]: value } : s)))

  const credits = data.subjects.reduce((sum, s) => sum + Number(s.credits), 0)
  const points = data.subjects.reduce((sum, s) => sum + Number(s.credits) * GRADES[s.grade], 0)
  const gpa = credits ? points / credits : 0

  const oldCgpa = Math.min(4, Math.max(0, Number(data.oldCgpa) || 0))
  const oldCredits = Math.max(0, Number(data.oldCredits) || 0)
  const allCredits = oldCredits + credits
  const cgpa = allCredits ? (oldCgpa * oldCredits + points) / allCredits : 0

  let advice = 'Enter your target CGPA and next semester credit hours.'
  const target = Number(data.target)
  const next = Number(data.nextCredits)
  if (target > 4) advice = 'Target CGPA cannot be more than 4.00.'
  else if (target > 0 && next > 0) {
    const need = (target * (allCredits + next) - cgpa * allCredits) / next
    if (need > 4) advice = 'This target is not possible in one semester. Try a slightly lower one.'
    else if (need <= 0) advice = 'You are already safely above this target.'
    else advice = `You need a GPA of at least ${(Math.ceil(need * 100 - 1e-9) / 100).toFixed(2)} next semester.`
  }

  const numberInput = (key, label, max) => (
    <label>
      {label}
      <input type="number" min="0" max={max} step="any" value={data[key]} onChange={(e) => set(key, e.target.value)} />
    </label>
  )

  return (
    <main style={{ '--main': THEMES[theme][1], '--alt': THEMES[theme][2] }}>
      <style>{css}</style>

      <nav>
        <b>Superior Student Portal</b>
        <a href="#subjects">Subjects</a>
        <a href="#chart">Grade chart</a>
        <a href="#planner">Planner</a>
      </nav>

      <header
        title="Click to change color"
        onClick={(e) => {
          if (!e.target.closest('input, button')) set('theme', (theme + 1) % THEMES.length)
        }}
      >
        <div>
          <p>{greeting}{data.student ? `, ${data.student}` : ''}!</p>
          <h1>Superior Student Portal</h1>
          <p>{now.toDateString()}, {now.toLocaleTimeString()}</p>
          <input aria-label="Your name" placeholder="Type your name" value={data.student || ''} onChange={(e) => set('student', e.target.value)} />
          <p className="chips">
            <span>{data.subjects.length} subjects</span>
            <span>{credits} credit hours</span>
          </p>
          <div className="themes">
            {THEMES.map(([name, color], i) => (
              <button key={name} aria-label={`${name} color`} aria-pressed={i === theme} title={name} style={{ background: color }} onClick={() => set('theme', i)} />
            ))}
          </div>
        </div>
        <div className="scores">
          {[['Semester GPA', gpa], ['CGPA', cgpa]].map(([label, value]) => (
            <div key={label}><strong>{value.toFixed(2)}</strong>{label}</div>
          ))}
        </div>
      </header>

      <section id="subjects">
        <h2>This semester</h2>
        {data.subjects.map((s, i) => (
          <div className="row" key={s.id}>
            <input aria-label="Subject name" placeholder={`Subject ${i + 1}`} value={s.name} onChange={(e) => edit(s.id, 'name', e.target.value)} />
            <select aria-label="Credit hours" value={s.credits} onChange={(e) => edit(s.id, 'credits', Number(e.target.value))}>
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} cr</option>)}
            </select>
            <select aria-label="Grade" value={s.grade} onChange={(e) => edit(s.id, 'grade', e.target.value)}>
              {Object.keys(GRADES).map((g) => <option key={g}>{g}</option>)}
            </select>
            <button className="remove" onClick={() => set('subjects', data.subjects.filter((x) => x.id !== s.id))}>Remove</button>
          </div>
        ))}
        <button onClick={() => set('subjects', [...data.subjects, newSubject()])}>Add subject</button>
      </section>

      <section id="chart">
        <h2>Grade chart</h2>
        {data.subjects.map((s, i) => (
          <div className="bar" key={s.id}>
            <span>{s.name || `Subject ${i + 1}`}</span>
            <div><i style={{ width: `${(GRADES[s.grade] / 4) * 100}%` }} /></div>
            <b>{s.grade}</b>
          </div>
        ))}
      </section>

      <div className="two" id="planner">
        <section>
          <h2>Previous semesters</h2>
          {numberInput('oldCgpa', 'Previous CGPA', 4)}
          {numberInput('oldCredits', 'Completed credit hours')}
          <small>First semester? Leave both empty.</small>
        </section>
        <section>
          <h2>Target planner</h2>
          {numberInput('target', 'Target CGPA', 4)}
          {numberInput('nextCredits', 'Next semester credit hours')}
          <p className="advice">{advice}</p>
        </section>
      </div>

      <footer>
        M.Shaheryar, Creator of App
        <small>Student project, not an official university website.</small>
      </footer>
    </main>
  )
}

const css = `
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; min-height: 100vh; background: linear-gradient(160deg, #f4f2ff, #eaf8f7); color: #232946; font-family: 'Segoe UI', sans-serif; }
#root { width: 100%; max-width: none; margin: 0; border: 0; text-align: left; display: block; }
main { max-width: 860px; margin: 0 auto; padding: 16px; }
h1, h2 { margin: 0 0 12px; color: inherit; font-family: inherit; letter-spacing: normal; }
h1 { font-size: 28px; }
h2 { font-size: 18px; }
nav { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; background: #232946; color: white; padding: 12px 18px; border-radius: 14px; }
nav b { margin-right: auto; }
nav a { color: #d9dcff; text-decoration: none; padding: 6px 12px; border-radius: 20px; }
nav a:hover { background: var(--main); color: white; }
header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px; margin-top: 16px; padding: 28px 24px; border-radius: 20px; color: white; background: linear-gradient(120deg, var(--main), color-mix(in srgb, var(--main) 80%, white), var(--alt)); background-size: 200% 200%; animation: flow 8s ease infinite alternate; }
header p { margin: 0; }
.scores { display: flex; gap: 16px; }
.scores div { position: relative; min-width: 120px; background: white; color: #232946; border-radius: 16px; padding: 12px; text-align: center; transform-origin: 50% -18px; animation: swing 3s ease-in-out infinite alternate; }
.scores div::before { content: ''; position: absolute; left: 50%; top: -18px; width: 2px; height: 18px; background: white; }
.scores div + div { animation-delay: -1.5s; }
.scores strong { display: block; font-size: 34px; color: var(--main); }
section { background: white; border-radius: 16px; padding: 18px; margin-top: 16px; box-shadow: 0 6px 20px #2329461a; scroll-margin-top: 12px; }
.row { display: grid; grid-template-columns: 1fr auto auto auto; gap: 8px; margin-bottom: 8px; }
input, select { font: inherit; padding: 9px; border: 1px solid #cfd2ee; border-radius: 9px; background: white; color: #232946; min-width: 0; }
input:focus, select:focus { outline: 2px solid var(--main); }
button { font: inherit; background: var(--main); color: white; border: 0; border-radius: 9px; padding: 9px 16px; cursor: pointer; }
button:hover { filter: brightness(1.1); }
button.remove { background: #ffe9e3; color: #a23b22; }
.bar { display: grid; grid-template-columns: 110px 1fr 30px; gap: 10px; align-items: center; margin-bottom: 10px; }
.bar span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.bar div { background: #eceefb; border-radius: 10px; height: 18px; overflow: hidden; }
.bar i { display: block; height: 100%; border-radius: 10px; background: repeating-linear-gradient(45deg, color-mix(in srgb, var(--main) 75%, white) 0 10px, var(--main) 10px 20px); background-size: 28px 28px; transition: width .6s; animation: move 1s linear infinite; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; scroll-margin-top: 12px; }
label { display: grid; gap: 4px; margin-bottom: 10px; }
.advice { background: #e3f7f4; border-left: 4px solid var(--alt); border-radius: 8px; padding: 10px; }
footer { text-align: center; padding: 20px; color: var(--main); font-weight: bold; }
header { cursor: pointer; }
header input { margin-top: 10px; }
.chips { display: flex; gap: 8px; margin-top: 10px !important; }
.chips span { background: #ffffff33; border-radius: 20px; padding: 4px 12px; }
.themes { display: flex; gap: 8px; margin-top: 10px; }
.themes button { width: 28px; height: 28px; padding: 0; border: 2px solid white; border-radius: 50%; }
.themes button[aria-pressed='true'] { outline: 3px solid white; outline-offset: 2px; }
footer small { display: block; font-weight: normal; color: #5a607f; }
@keyframes flow { to { background-position: 100% 100%; } }
@keyframes swing { from { transform: rotate(4deg); } to { transform: rotate(-4deg); } }
@keyframes move { to { background-position: 28px 0; } }
@media (max-width: 600px) { .two { grid-template-columns: 1fr; gap: 0; } .row { grid-template-columns: 1fr 1fr; } }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
`