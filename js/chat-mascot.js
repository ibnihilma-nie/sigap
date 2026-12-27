'use strict'

// These cues only change the illustration. The conversation and safety flow in
// sigi.js is authoritative. Never save a reaction or inspect an unsent draft.
function chatExpression(step, message) {
  if (step === 'danger') return null
  if (step === 'start' || step === 'family') return 'hello'

  const t = message.toLowerCase().replace(/([a-z])\1{2,}/g, '$1').replace(/\s+/g, ' ')
  const mixed = /\b(tak|tidak|belum|bukan|ga+k?|gk|e?ng+a+k?|kurang|jangan|tapi|padahal|masih|kecuali|walaupun|meski)\b/.test(t)
  const distress = /sedih|kecewa|nangis|menangis|khawatir|cemas|kesepian|sendiri(an)? di kelas|capek|lelah|tertekan|marah|kesal|kesel|malu|sakit|benci|putus asa|kehilangan|\b(?:down|stress?|galau)\b|[😢😭😔😞😟😰😥😣😡😠💔]/u
  const harm = /ejek|hina|pukul|tendang|dorong|kucil|dijauhi|dibenci|dipaksa|ganggu|ancam|kasar|jahat|korban|diserang|pelecehan|luka|dibuli/
  const positive = /senang|seneng|bahagia|gembira|\blega|lebih baik|membaik|berhasil|bersyukur|terima ?kasih|makasi|thanks|\bhappy\b|[😊😄🥰🎉]/u
  // An emoji or a thank-you must not override an account of harm.
  if (harm.test(t) || ['self','witness','reflect','physical','verbal','social','familyAct'].includes(step)) return 'concern'
  if (distress.test(t)) return /\b(tidak|gak|nggak|ga) (lagi )?(sedih|marah|cemas)\b/.test(t) ? 'comfort' : 'concern'
  if (step !== 'learn' && /rundung|bully|buli\b/.test(t)) return 'concern'
  if (step === 'learn' || step === 'digital') return 'read'
  if (mixed && (positive.test(t) || /nyaman|tenang/.test(t))) return 'comfort'
  if (/bingung|ragu|kenapa|gimana|bagaimana|mengapa|apa yang|[?🤔]/u.test(t)) return 'think'
  if (positive.test(t)) return 'happy'
  if (['selfNext','storyNext','witnessNext','pause','friend','sorry','familyCare'].includes(step)) return 'comfort'
  return 'listen'
}

const chatFaces = {
  hello:   ['dengar', 'Sigi menyambutmu', 'M78 67Q84 60 91 63M134 63Q142 59 148 66'],
  listen:  ['dengar', 'Sigi mendengarkan dengan saksama', 'M78 66Q84 61 91 63M134 63Q142 61 148 66'],
  think:   ['dengar', 'Sigi memiringkan kepala sambil berpikir', 'M78 67Q84 64 91 65M134 60Q141 54 148 59'],
  concern: ['peluk', 'Sigi menatap dengan penuh perhatian sambil memeluk hati', 'M78 67Q87 66 92 60M134 60Q139 66 148 67'],
  comfort: ['peluk', 'Sigi memeluk hati dan tersenyum lembut', 'M78 65Q86 64 92 60M134 60Q141 64 148 65'],
  read:    ['baca', 'Sigi menyimak sambil membuka buku', 'M78 64Q85 60 91 65M134 65Q141 60 148 64'],
  happy:   ['semangat', 'Sigi tersenyum lebar dengan mata terpejam', 'M78 65Q83 57 91 61M134 61Q142 57 148 65']
}

const chatPaint = `<defs>
  <linearGradient id="sc-shell" x2=".97" y2=".33">
    <stop stop-color="var(--shell)"/><stop offset=".44" stop-color="#d4edff"/><stop offset="1" stop-color="var(--cape)"/>
  </linearGradient>
  <linearGradient id="sc-tuft" x2=".48" y2="1">
    <stop stop-color="#f7ffff"/><stop offset=".52" stop-color="var(--curl)"/><stop offset="1" stop-color="var(--shell)"/>
  </linearGradient>
  <linearGradient id="sc-cloth" x2=".1" y2=".98">
    <stop stop-color="var(--ribbon)"/><stop offset=".57" stop-color="var(--cape)"/><stop offset="1" stop-color="var(--edge)"/>
  </linearGradient>
  <linearGradient id="sc-white" x2=".18" y2=".98">
    <stop stop-color="#fff"/><stop offset=".74" stop-color="#f8f7ff"/><stop offset="1" stop-color="#cfddff"/>
  </linearGradient>
  <linearGradient id="sc-pink" x2=".2" y2="1">
    <stop stop-color="#ffcade"/><stop offset=".6" stop-color="#ff8bbb"/><stop offset="1" stop-color="#ef6fa6"/>
  </linearGradient>
  <linearGradient id="sc-ink" x2="0" y2="1">
    <stop stop-color="#202859"/><stop offset="1" stop-color="#445bb1"/>
  </linearGradient>
  <g id="sc-eye">
    <ellipse rx="9.2" ry="11.5" fill="url(#sc-ink)"/>
    <path d="M-7 7Q-3 1 8 4Q2 17-7 7" fill="#617fe0" opacity=".85"/>
    <circle cx="2.8" cy="-5" r="3.4" fill="#fff"/><circle cx="-4" cy="4.5" r="1.3" fill="#dee9ff"/>
  </g>
  <path id="sc-heart" d="M0 6C-25-9-9-23 0-13C9-23 25-9 0 6Z" fill="url(#sc-pink)" stroke="#b74c86" stroke-width="2"/>
  <path id="sc-star" d="M0-12Q2-3 10 0Q2 3 0 12Q-2 3-10 0Q-2-3 0-12" stroke="#e69e26" stroke-width="2.5" fill="#ffe678"/>
</defs>`

function chatFeatures(expression, brows) {
  const happy = expression === 'happy'
  const eyes = happy
    ? '<path d="M78 85Q87 70 96 85M130 85Q139 70 148 85" fill="none" stroke="#273465" stroke-width="5.8"/>'
    : `<g class="sc-eyes" transform="translate(0 ${expression === 'read' ? 5 : 0})">
        <use href="#sc-eye" x="88" y="82"/><use href="#sc-eye" x="138" y="82"/>
      </g>`
  let mouth = '<path d="M106 95Q113 101 120 95" fill="none" stroke="#4c407a" stroke-width="3.6"/>'
  if (happy || expression === 'hello') mouth = `<path d="M102 93Q113 95 124 93C123 111 103 111 102 93" fill="#563f7d"/>
    <path d="M104 100Q113 95 122 100Q113 112 104 100" fill="#ff93a9"/>`
  if (expression === 'concern') mouth = '<path d="M106 99Q113 93 120 99" fill="none" stroke="#51417d" stroke-width="3.6"/>'
  if (expression === 'think') mouth = '<ellipse cx="114" cy="97" rx="4" ry="4.6" fill="#51417d"/>'
  return `<g class="sc-features">
    <path d="${brows}" fill="none" stroke="#3a4582" stroke-width="3.8"/>
    <g fill="#ffafbe" opacity=".75"><ellipse cx="72" cy="95" rx="8.5" ry="5"/><ellipse cx="154" cy="95" rx="8.5" ry="5"/></g>
    ${eyes}${mouth}
  </g>`
}

function chatProp(pose) {
  if (pose === 'dengar' || pose === 'semangat') return `<g stroke="#303879" stroke-width="3.5">
    <path d="M65 152C39 145 24 115 32 99C37 87 52 91 51 104Q49 116 68 132C75 139 74 151 65 152" fill="url(#sc-white)"/>
    <path d="M151 148Q167 138 171 120C175 108 190 111 188 126C186 139 175 151 158 156Z" fill="url(#sc-white)"/>
  </g>`
  const prop = pose === 'baca'
    ? `<path d="M68 115Q90 109 111 123Q130 109 153 115L153 149L111 166L68 149Z" fill="white" stroke="#5262ae"/>
       <path d="M62 120Q89 119 111 130Q132 119 160 120L157 153L111 169L65 153Z" fill="url(#sc-cloth)"/>
       <path d="M111 130V167" stroke="#484e9c"/><use href="#sc-star" transform="translate(137 139) scale(.7)"/>`
    : `<path d="M111 166C28 131 85 88 111 119C137 88 194 131 111 166Z" fill="url(#sc-pink)" stroke="#ac427f"/>
       <path d="M81 125Q85 115 96 117" stroke="white" fill="none" stroke-width="5" opacity=".9"/>`
  return `<g class="sc-prop" stroke="#373f85" stroke-width="3.6">${prop}
    <g fill="url(#sc-white)">
      <ellipse cx="69" cy="141" rx="18" ry="12.5" transform="rotate(16 69 141)"/>
      <ellipse cx="153" cy="141" rx="18" ry="12.5" transform="rotate(-16 153 141)"/>
    </g>
  </g>`
}

function chatAccent(expression) {
  if (expression === 'happy') return '<use href="#sc-star" x="189" y="33"/><use href="#sc-star" x="26" y="49"/>'
  if (expression === 'comfort' || expression === 'concern') return '<use href="#sc-heart" transform="translate(190 42) rotate(15) scale(.8)"/>'
  if (expression === 'think') return '<g fill="#7963cf"><path d="M185 27C186 17 203 19 200 30C199 35 191 33 191 41" stroke="#7963cf" stroke-width="5.5" fill="none"/><circle cx="191" cy="49" r="3.3"/></g>'
  return '<path d="M184 42L191 29M193 50L206 42M197 60L207 59" stroke="var(--edge)" stroke-width="5.4"/>'
}

// Previous messages use these small, still portraits. The title animates separately.
const miniFaces = Object.entries(chatFaces).map(([name, [, , brows]]) =>
  `<g id="sc-face-${name}">${chatFeatures(name, brows)}</g>`
).join('')

function chatMascot(react = false) {
  const expression = replyExpression(state.chats.length - 1)
  if (!expression) return ''
  const [pose, label, brows] = chatFaces[expression]
  // The neck is the pivot. The face dips inside the head, while the body stays planted.
  return `<svg class="chat-sigi pose-${pose}" viewBox="0 0 220 174" role="img" aria-label="${label}"
    data-expression="${expression}" data-motion="${react && !motionPaused ? 'reply' : 'idle'}" stroke-linejoin="round" stroke-linecap="round">
    ${chatPaint}
    <defs>${miniFaces}</defs>
    <ellipse cx="111" cy="162" rx="74" ry="7" fill="#5540a4" opacity=".11"/>
    <g stroke="#393c8a" stroke-width="3.5">
      <path d="M62 111Q104 92 146 111Q167 136 193 139Q209 140 187 156C178 166 167 155 156 159Q128 167 99 151Z" fill="url(#sc-cloth)"/>
      <ellipse cx="110" cy="128" rx="48" ry="36" fill="url(#sc-white)"/>
    </g>
    <g class="sc-nod">
      <g id="sc-head" stroke-linecap="round" stroke-linejoin="round">
        <path d="M35 86C28-4 175-21 184 83" fill="none" stroke="#323579" stroke-width="14"/>
        <path d="M35 86C28-4 175-21 184 83" fill="none" stroke="url(#sc-cloth)" stroke-width="8"/>
        <ellipse cx="179" cy="82" rx="16" ry="25" fill="url(#sc-cloth)" stroke="#353b80" stroke-width="4"/>
        <path d="M54 57C48 38 81 17 119 23C134 1 162 9 154 36C193 59 186 112 146 127Q103 143 67 120Q26 96 54 57Z" fill="url(#sc-shell)" stroke="#334986" stroke-width="4"/>
        <path d="M63 89C63 61 90 46 130 45C164 48 182 90 156 111Q139 126 112 125C79 125 63 109 63 89" fill="url(#sc-white)"/>
        <path d="M76 57Q135 72 144 38L104 42Z" fill="#a3afdf" opacity=".5"/>
        <path d="M60 66C33 55 73 17 118 25C128 10 147 6 152 23C159 47 126 56 106 52Q91 51 60 66" fill="url(#sc-tuft)"/>
        <path d="M76 60C100 50 132 29 130 18C163 7 159 58 112 52Q95 49 76 60" fill="#c9efff" opacity=".87"/>
        <path d="M58 48Q74 25 113 28" stroke="#f4ffff" stroke-width="2.5" fill="none"/>
        <g stroke="#353575" stroke-width="3.6">
          <ellipse cx="43" cy="86" rx="20" ry="27" fill="url(#sc-cloth)" transform="rotate(-12 43 86)"/>
          <ellipse cx="38" cy="88" rx="15.4" ry="21" fill="url(#sc-cloth)" transform="rotate(-12 38 88)"/>
          <path d="M53 100Q65 112 85 109" fill="none" stroke-width="5"/>
          <rect x="81" y="103" width="18" height="11" rx="5" fill="url(#sc-cloth)" stroke-width="3"/>
        </g>
      </g>
      ${chatFeatures(expression, brows)}
    </g>
    <g stroke="#514492" stroke-width="3.3">
      <path d="M64 113Q111 139 157 113Q172 140 128 140Q107 150 90 140Q52 140 64 113" fill="url(#sc-cloth)"/>
      <path d="M96 130Q110 120 126 130Q126 149 111 153Q96 149 96 130Z" fill="url(#sc-white)"/>
    </g>
    <path d="M111 146C94 136 106 129 111 136C116 129 129 136 111 146" fill="var(--edge)"/>
    ${chatProp(pose)}
    <g class="sc-accent">${chatAccent(expression)}</g>
  </svg>`
}

function replyAvatar(index) {
  const expression = replyExpression(index)
  if (!expression) return icon('Shield', 32)
  return `<span class="avatar" aria-hidden="true"><svg class="chat-mini" viewBox="25 -7 167 167" stroke-linecap="round">
    <use href="#sc-head"/><use href="#sc-face-${expression}"/></svg></span>`
}
