/* Content that needs approval before it may appear (HOM-07 to HOM-10, DEL-02).
   A record shows only when approved is true and expires is today or later.
   Bracketed text is a placeholder, never a claim. View the drafts with home.html?preview=1 */
window.HOME_CONTENT = {
  value: [
    { approved: false, expires: '', title: '[Efficiency metric with unit]', text: '[Scope, baseline and period]', link: 'platform/roi/', linkText: 'See the evidence' },
    { approved: false, expires: '', title: '[Productivity metric with unit]', text: '[Scope, baseline and period]', link: 'platform/roi/', linkText: 'See the evidence' },
    { approved: false, expires: '', title: '[Return on investment, %]', text: '[Benefit, cost and period]', link: 'platform/roi/', linkText: 'See the evidence' }
  ],
  trust: [
    { approved: false, expires: '', title: '[Regulator reference]', text: '[Product and deployment scope, approved wording]', link: 'trust-center/', linkText: 'See the reference' },
    { approved: false, expires: '', title: '[Customer logo]', text: '[Written permission on file]', link: 'interact/case-studies/', linkText: 'Read the story' },
    { approved: false, expires: '', title: '[Certification]', text: '[Scope and dates]', link: 'trust-center/', linkText: 'See the certificate' }
  ],
  stories: [
    { approved: false, expires: '', title: '[One measured customer result]', text: '[Customer, challenge, module, period and source]', link: 'interact/case-studies/', linkText: 'Read the full story' }
  ],
  // for an event, set expires to its end date: it then leaves the list by itself
  news: [
    { approved: false, expires: '', title: '[Product update]', text: '[Release date and module]', link: 'interact/news/', linkText: 'Read the update' },
    { approved: false, expires: '', title: '[Upcoming event]', text: '[Date, time zone and venue]', link: 'interact/events/', linkText: 'See the event' }
  ]
};
