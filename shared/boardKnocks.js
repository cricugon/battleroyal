// Milisegundos del reloj de la sala. El puño primero se levanta, después
// suena el golpe y, tras el rebote, la misma mano puede volver a golpear.
export const impactMs=300,knockMs=740,scoldMs=4500

export function canKnock(board,seat,now){
 return board?.phase==='playing'&&!board.visit&&board.queue.includes(seat)&&now<board.due&&
  now>=(board.knocks?.hands[seat]??-Infinity)+knockMs
}
