// One color sheet shared across every UI surface. Coordinates in 1/5 source pixels.
function crewPortrait(colorIndex,hat,dead=false,cls='',tint='#f76b15'){
 const col=hat%6,row=Math.floor(hat/6);
 return `<svg aria-hidden="true" class="pod ${cls}" style="--suit:${tint};--phase:-${(colorIndex+hat)%19/10}s;overflow:hidden" viewBox="0 0 40 52">
 <g class="portraitCrop"><image href="kit/crew${colorIndex}.webp?v=21" x="${-40*col}" y="${-52*row}" width="240" height="260"/>
 <path class="blink" stroke="#ceff38" stroke-width="1.84" stroke-linecap="round" d="M16.85 23l.32 2.25m6-2.25-.32 2.25"/>
</g> ${dead?'<path d="M6 10L34 47M34 10L6 47" stroke="#ff4d5e" stroke-width="4" stroke-linecap="round"/>':''}</svg>`
}
