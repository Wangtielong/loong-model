// The single bed design occupies one slot. Width is chosen on the detail view.
export const displayItem=m=>m.family!==15||m.id==='bed-1800'
export const isBlind=m=>m.family===44||m.family>=49&&m.family<=51
