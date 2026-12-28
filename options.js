export const cabinetTypes={
 wardrobe:['衣柜',3000,2400,600],sideboard:['餐边柜',2100,880,450],bookcase:['书柜',2400,2250,360],entry:['玄关柜',2000,2250,400],tv:['电视柜',2600,450,430]
}
export function defaults(type){
 const [,width,height,depth]=cabinetTypes[type]
 return {type,width,height,depth,bays:layout(type,width)}
}
export function layout(type,width){
 const n=Math.round(width/500),mid=Math.floor(n/2)
 return Array.from({length:n},(_,i)=>({
  wardrobe:i===mid?'drawers':i===mid-1?'open':'door',
  bookcase:i%3===1?'niche':'open',
  entry:i===mid||i===mid-1?'niche':'door',
  sideboard:i===mid?'drawers':i===mid-1?'open':'door',
  tv:i===mid?'open':'drawers'
 })[type])
}
