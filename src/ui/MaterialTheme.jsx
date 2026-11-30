'use client'

import {AppRouterCacheProvider} from '@mui/material-nextjs/v16-appRouter'
import {createTheme, ThemeProvider} from '@mui/material/styles'

const theme=createTheme({
  typography:{
    fontFamily:"'Manrope Variable', system-ui, sans-serif",
    button:{fontWeight:750, textTransform:'none'},
  },
  shape:{borderRadius:10},
  components:{
    MuiButton:{defaultProps:{disableElevation:true},styleOverrides:{
      root:{minHeight:44},
      contained:{backgroundColor:'var(--action)',color:'var(--action-ink)','&:hover':{backgroundColor:'var(--action-hover)'}},
      outlined:{borderColor:'var(--line)',color:'var(--fg)','&:hover':{borderColor:'var(--accent)',backgroundColor:'var(--surface)'}},
      text:{color:'var(--fg)'},
    }},
    MuiIconButton:{styleOverrides:{root:{color:'var(--fg)',minWidth:44,minHeight:44,'&:hover':{color:'var(--accent)'}}}},
    MuiDialog:{styleOverrides:{paper:{background:'var(--surface)',color:'var(--fg)',border:'1px solid var(--line)',backgroundImage:'none'}}},
    MuiMenu:{styleOverrides:{paper:{background:'var(--surface)',color:'var(--fg)',border:'1px solid var(--line)'}}},
    MuiDrawer:{styleOverrides:{paper:{background:'var(--header)',color:'var(--fg)',backgroundImage:'none'}}},
    MuiPaper:{defaultProps:{elevation:0},styleOverrides:{root:{backgroundImage:'none',color:'var(--fg)'}}},
    MuiInputBase:{styleOverrides:{root:{fontFamily:'inherit',color:'var(--fg)'}}},
    MuiCheckbox:{styleOverrides:{root:{color:'var(--muted)','&.Mui-checked':{color:'var(--accent)'}}}},
  },
})

export default function MaterialTheme({children}) {
  return <AppRouterCacheProvider options={{enableCssLayer:true}}>
    <ThemeProvider theme={theme}>{children}</ThemeProvider>
  </AppRouterCacheProvider>
}
