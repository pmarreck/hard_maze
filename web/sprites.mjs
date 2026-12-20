export const colors = {k:'#252039',b:'#9f3827',r:'#ec5723',o:'#ff912c',y:'#ffcc45',
  w:'#fffde8',p:'#ff9f85',a:'#99461e',s:'#ff9300',g:'#ffdf22',l:'#fff983'}
export const fox = [
  '.kk.........kk.',
  '.krk.......krk.',
  '.kokk.....kkok.',
  '.kowrkkkkkrwok.',
  '.koorooooorook.',
  '.krooooooooork.',
  '.kookwooowkook.',
  'krookkoookkoork',
  'kwwwooooooowwwk',
  '.kwwwwkkkwwwwk.',
  '..kbwwwkwwwbk..',
  '....kkkkkkk....'
]
export const star = [
  '......aaa......',
  '......ala......',
  '.....allga.....',
  '.....algga.....',
  '....algggga....',
  'aaaalggggggaaaa',
  'alllgggggggggsa',
  '.aggggggggggsa.',
  '..aggggggggsa..',
  '...aggggggsa...',
  '...aggggggsa...',
  '..algggsgggsa..',
  '..aggsaaasgsa..',
  '..asaa...aasa..',
  '..aa.......aa..'
]

// @big_o {"function":"sprites.paint","id":"sprite","n":"pixels","work":"pixel visits","model":"O(n)"}
export function paint(rows,pixel) {
  rows.forEach((row,y)=>[...row].forEach((c,x)=>{if(colors[c]) pixel(x,y,colors[c])}))
}
