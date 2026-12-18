export default {
  slug: 'notika', name: 'Notika', color: '#01765B',
  mount: '#store-content',
  hide: ':scope > .store-overview',
  widgets: ':scope > .store-overview > :is(.notika-status-area, .sale-statistic-area, .notika-email-post-area, .realtime-statistic-area, .system-overview-area)',
  card: 'notika-shadow',
  body: 'store-tool-body',
  heading: 'h5 mb-0',
  primary: 'btn btn-success',
  secondary: 'btn btn-outline-success',
  input: 'form-control',
  table: 'table table-hover align-middle',
  title: 'h4 mb-0',
  destinations: {
    components: 'buttons.html',
    theme: 'index.html?tool=theme',
    calendar: 'index.html?tool=calendar',
    email: 'inbox.html',
    compose: 'compose-email.html',
    chat: 'index.html#chat-messages',
    profile: 'contact.html',
    settings: 'index.html?tool=customize',
    signin: 'login-register.html',
    signup: 'login-register.html#l-register',
    invoice: 'invoice.html',
    analytics: 'analytics.html',
    maps: 'google-map.html'
  }
};
