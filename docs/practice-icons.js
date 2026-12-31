// Two-ink terminal decals. Keep the silhouettes readable down to 36px.
function practiceIcon(type){
 const line=d=>'<path fill="none" stroke="#131620" stroke-width="5" d="'+d+'"/>';
 const shapes={
  wires:'M12 9v12h12v-12m-6 12v8c0 17 28-5 28 11v5m-6-1h12v11m-41-9h12v10M17 46v-4m23-32v10h12v-10m-6 10v5',
  swipe:'M8 15h48v34H8z M9 24h46 M16 34h9v6h-9z M39 36h9',
  simon:'M10 10h17v17H10zM37 10h17v17H37zM10 37h17v17H10zM37 37h17v17H37zM14 18h9m-4-4v9',
  numbers:'M18 54h28M32 53V39M16 23a16 16 0 1 0 32 0 16 16 0 1 0-32 0M13 23h38M32 7v31',
  fill:'M7 54h34M12 54V11h24v43M13 30h22M37 26q7 0 7 6v9q0 9 9 5V22l-7-9M20 40h7',
  pour:'M22 14h22v11H22zM22 22l-9-4-4 7 10 7-2 21h33V25h-7M27 33l12 12M27 45l12-12',
  align:'M32 26a6 6 0 1 0 .1 0M29 25Q14 9 37 7l-1 19M39 33q21-5 14 14l-16-9M28 38q-2 22-18 7l16-11',
  calib:'M10 44a24 24 0 1 1 44 0zM32 44l10-18M14 32h5M32 13v6M23 53h18',
  chart:'M10 44l11-23 18 17 15-22M8 43h7v7H8zM48 14h8v8h-8zM33 14h5M29 51h3',
  steer:'M8 30l16-2 8-16 8 16 16 2-1 8H39l-7 11-7-11H9zM14 46v6M50 46v6',
  aster:'M12 28l10-15 19-2 13 15-4 20-22 8-17-11zM28 23l-6 7 6 6 7-9zM40 41h1',
  leaves:'M7 35L43 14 52 29 16 50Z M30 43l7 12 8-5-7-12 M44 47h13M8 20h10M13 15v10',
  divert:'M10 19h16q16 0 16 15v13M34 41l8 8 8-8M12 11v16M20 42h-9M46 15h7',
  accept:'M37 7 16 33h14l-4 16 23-27H34zM12 46v9h40v-9',
  trash:'M11 17h42M24 16V9h16v7M16 18l4 36h24l4-36M27 28v15M37 28v15',
  inspect:'M21 9h22M26 10v17L12 49l4 5h32l4-5-14-22V10M21 36h22M29 44h1',
  scan:'M9 22V9h13M42 9h13v13M55 42v13H42M9 42v13h13M16 32h32M25 23h14M23 42h18',
  shield:'M32 7 52 15v16Q50 46 32 56 13 44 12 31V15zM22 31l7 8 13-16',
  download:'M32 9v29M19 27l13 13 13-13M11 39v13h42V39',
  upload:'M10 31h10l6-19 11 39 7-20h10',
  switches:'M15 11v42M32 11v42M49 11v42M9 19h12v6H9zM26 39h12v6H26zM43 24h12v6H43z',
  hand:'M22 53 9 34q-3-8 5-6l7 7V14q3-7 8 0v14-17q4-8 8 0v17-13q4-6 8 0v15-8q4-6 8 0v17l-8 14z',
  code:'M17 27V17a15 15 0 0 1 30 0v10M12 27h40v26H12zM31 37v7h2v-7z',
  dial:'M24 19q-13 12 0 25M16 11q-21 21 0 41M40 19q13 12 0 25M48 11q21 21 0 41M32 29v6'
 };
 return '<svg aria-hidden="true" viewBox="0 0 64 64" stroke-linejoin="round" stroke-linecap="round">'+line(shapes[type])+'</svg>'
}
