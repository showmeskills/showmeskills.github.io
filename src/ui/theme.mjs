// GetHours uses the visitor's local clock when this runs in the browser.
export function automaticTheme(hour=new Date().getHours()){
  return hour>=6&&hour<18?'light':'dark'
}

export function readThemePreference(){
  try{
    const value=localStorage.getItem('terry-theme')
    return value==='light'||value==='dark'?value:null
  }catch{return null}
}
