// The order here is the homepage carousel order.
export const featuredProjects = {
  support: {
    stack: 'With U',
    screens: [
      {id: 'home', width: 750, height: 1624},
      {id: 'create', width: 750, height: 1904},
      {id: 'chat', width: 750, height: 1624},
    ],
  },
  cms: {
    stack: 'Next.js · React',
    icons: ['database', 'code', 'browser'],
  },
  frontend: {
    stack: 'React · Angular · single-spa',
    icons: ['layout', 'plugs-connected', 'squares-four'],
  },
}

export const projectCatalog = {
  ...featuredProjects,
  frontend: {
    ...featuredProjects.frontend,
    links: {
      evidence: '/writing/react-angular-micro-frontends/',
      contact: '/contact/?tab=message&category=recruitment',
    },
  },
  talia: {
    stack: 'Next.js · Go · Whisper · Gemma · Telegram',
    links: {
      evidence: '/contact/',
      contact: '/contact/?tab=message&category=collaboration',
    },
  },
}
