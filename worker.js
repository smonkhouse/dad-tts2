/**
 * DAD JOKE-O-MATIC — Cloudflare Worker TTS Proxy
 * ──────────────────────────────────────────────
 * Uses ElevenLabs TTS (primary) with OpenAI as fallback.
 *
 * SETUP (5 minutes, free):
 * 1. Go to https://dash.cloudflare.com → Workers & Pages → Create Worker
 * 2. Paste this entire file into the editor → Save and Deploy
 * 3. Settings → Variables and Secrets → Add:
 *      ELEVENLABS_API_KEY  = your ElevenLabs key  (Encrypt ✓)
 *      OPENAI_API_KEY      = your OpenAI key       (Encrypt ✓)  ← optional fallback
 *      ALLOWED_ORIGIN      = *
 * 4. Copy your Worker URL → paste into dad-joke-generator.html
 */

const EL_PERSONAS = {
  0:  { id:'TxGEqnHWrfWFTfGW9XjX', name:'Josh',    stab:0.65, sim:0.75, sty:0.05 },
  1:  { id:'ErXwobaYiN019PkySvjV', name:'Antoni',   stab:0.50, sim:0.75, sty:0.12 },
  2:  { id:'VR6AewLTigWG4xSOukaG', name:'Arnold',   stab:0.60, sim:0.78, sty:0.08 },
  3:  { id:'onwK4e9ZLuTAKqWW03F9', name:'Daniel',   stab:0.68, sim:0.80, sty:0.18 },
  4:  { id:'pNInz6obpgDQGcFmaJgB', name:'Adam',     stab:0.85, sim:0.70, sty:0.01 },
  5:  { id:'yoZ06aMxZJJ28mfd3POQ', name:'Sam',      stab:0.35, sim:0.70, sty:0.25 },
  6:  { id:'IKne3meq5aSn9XLyUdCD', name:'Charlie',  stab:0.88, sim:0.75, sty:0.02 },
  7:  { id:'ErXwobaYiN019PkySvjV', name:'Antoni',   stab:0.38, sim:0.70, sty:0.28 },
  8:  { id:'TxGEqnHWrfWFTfGW9XjX', name:'Josh',    stab:0.82, sim:0.80, sty:0.01 },
  9:  { id:'VR6AewLTigWG4xSOukaG', name:'Arnold',   stab:0.62, sim:0.75, sty:0.08 },
  10: { id:'pNInz6obpgDQGcFmaJgB', name:'Adam',     stab:0.72, sim:0.75, sty:0.04 },
  11: { id:'ErXwobaYiN019PkySvjV', name:'Antoni',   stab:0.42, sim:0.70, sty:0.20 },
  12: { id:'onwK4e9ZLuTAKqWW03F9', name:'Daniel',   stab:0.82, sim:0.82, sty:0.02 },
  13: { id:'yoZ06aMxZJJ28mfd3POQ', name:'Sam',      stab:0.55, sim:0.75, sty:0.14 },
  14: { id:'IKne3meq5aSn9XLyUdCD', name:'Charlie',  stab:0.68, sim:0.80, sty:0.10 },
  15: { id:'TxGEqnHWrfWFTfGW9XjX', name:'Josh',    stab:0.78, sim:0.80, sty:0.03 },
  16: { id:'VR6AewLTigWG4xSOukaG', name:'Arnold',   stab:0.58, sim:0.78, sty:0.12 },
  17: { id:'yoZ06aMxZJJ28mfd3POQ', name:'Sam',      stab:0.52, sim:0.75, sty:0.16 },
  18: { id:'ErXwobaYiN019PkySvjV', name:'Antoni',   stab:0.48, sim:0.72, sty:0.20 },
  19: { id:'onwK4e9ZLuTAKqWW03F9', name:'Daniel',   stab:0.84, sim:0.84, sty:0.03 },
  20: { id:'pNInz6obpgDQGcFmaJgB', name:'Adam',     stab:0.80, sim:0.75, sty:0.02 },
  21: { id:'VR6AewLTigWG4xSOukaG', name:'Arnold',   stab:0.32, sim:0.70, sty:0.30 },
  22: { id:'onwK4e9ZLuTAKqWW03F9', name:'Daniel',   stab:0.90, sim:0.88, sty:0.01 },
  23: { id:'IKne3meq5aSn9XLyUdCD', name:'Charlie',  stab:0.84, sim:0.84, sty:0.05 },
  24: { id:'pNInz6obpgDQGcFmaJgB', name:'Adam',     stab:0.70, sim:0.78, sty:0.06 },
  25: { id:'onwK4e9ZLuTAKqWW03F9', name:'Daniel',   stab:0.55, sim:0.80, sty:0.22 },
  26: { id:'TxGEqnHWrfWFTfGW9XjX', name:'Josh',    stab:0.72, sim:0.80, sty:0.08 },
  27: { id:'IKne3meq5aSn9XLyUdCD', name:'Charlie',  stab:0.70, sim:0.78, sty:0.06 },
  28: { id:'onwK4e9ZLuTAKqWW03F9', name:'Daniel',   stab:0.75, sim:0.80, sty:0.04 },
  29: { id:'ErXwobaYiN019PkySvjV', name:'Antoni',   stab:0.45, sim:0.72, sty:0.18 },
  30: { id:'pNInz6obpgDQGcFmaJgB', name:'Adam',     stab:0.90, sim:0.82, sty:0.01 },
  31: { id:'IKne3meq5aSn9XLyUdCD', name:'Charlie',  stab:0.60, sim:0.75, sty:0.10 },
  32: { id:'TxGEqnHWrfWFTfGW9XjX', name:'Josh',    stab:0.75, sim:0.78, sty:0.04 },
  33: { id:'VR6AewLTigWG4xSOukaG', name:'Arnold',   stab:0.80, sim:0.80, sty:0.06 },
};

const OPENAI_VOICES = {
  default: 'onyx',
  map: {
    0:'onyx',1:'echo',2:'fable',3:'onyx',4:'onyx',5:'nova',6:'echo',7:'fable',
    8:'onyx',9:'onyx',10:'onyx',11:'alloy',12:'onyx',13:'echo',14:'onyx',15:'onyx',
    16:'fable',17:'onyx',18:'alloy',19:'echo',20:'onyx',21:'fable',22:'onyx',23:'echo',
    24:'onyx',25:'fable',26:'onyx',27:'echo',28:'echo',29:'alloy',30:'onyx',31:'echo',
    32:'onyx',33:'fable',
  }
};

export default {
  async fetch(request, env) {
    const allowedOrigin = env.ALLOWED_ORIGIN || '*';
    const corsHeaders = {
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    let body;
    try { body = await request.json(); } catch { return errRes('Invalid JSON', 400, corsHeaders); }
    const { text, personaIndex, speed } = body;
    if (!text || typeof text !== 'string' || text.length > 4096) return errRes('text required, max 4096 chars', 400, corsHeaders);
    const idx = Math.max(0, Math.min(33, parseInt(personaIndex) || 0));
    if (env.ELEVENLABS_API_KEY) {
      const persona = EL_PERSONAS[idx] || EL_PERSONAS[0];
      const elSpeed = Math.min(1.2, Math.max(0.7, parseFloat(speed) || 1.0));
      let elRes;
      try {
        elRes = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${persona.id}?output_format=mp3_44100_128`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'xi-api-key': env.ELEVENLABS_API_KEY },
          body: JSON.stringify({ text, model_id: 'eleven_turbo_v2_5', voice_settings: { stability: persona.stab, similarity_boost: persona.sim, style: persona.sty, use_speaker_boost: true } }),
        });
      } catch { elRes = null; }
      if (elRes?.ok) {
        const audio = await elRes.arrayBuffer();
        return new Response(audio, { status: 200, headers: { ...corsHeaders, 'Content-Type': 'audio/mpeg', 'X-TTS-Engine': `elevenlabs-${persona.name}`, 'Cache-Control': 'no-store' } });
      }
      if (elRes?.status === 401) return errRes('Invalid ElevenLabs API key', 401, corsHeaders);
    }
    if (env.OPENAI_API_KEY) {
      const voice = OPENAI_VOICES.map[idx] || OPENAI_VOICES.default;
      const ttsSpeed = Math.min(4.0, Math.max(0.25, parseFloat(speed) || 1.0));
      let oaiRes;
      try {
        oaiRes = await fetch('https://api.openai.com/v1/audio/speech', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'tts-1-hd', input: text, voice, response_format: 'mp3', speed: ttsSpeed }),
        });
      } catch (err) { return errRes('OpenAI request failed: ' + err.message, 502, corsHeaders); }
      if (oaiRes.ok) {
        const audio = await oaiRes.arrayBuffer();
        return new Response(audio, { status: 200, headers: { ...corsHeaders, 'Content-Type': 'audio/mpeg', 'X-TTS-Engine': `openai-${voice}`, 'Cache-Control': 'no-store' } });
      }
      let oaiErr = `OpenAI ${oaiRes.status}`;
      try { const j = await oaiRes.json(); oaiErr = j?.error?.message || oaiErr; } catch {}
      return errRes(oaiErr, oaiRes.status === 401 ? 401 : 502, corsHeaders);
    }
    return errRes('No TTS API key configured. Add ELEVENLABS_API_KEY in Worker Settings → Variables.', 500, corsHeaders);
  },
};

function errRes(message, status, corsHeaders) {
  return new Response(JSON.stringify({ error: message }), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}
