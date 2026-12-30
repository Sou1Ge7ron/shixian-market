export const routes = {
  home: '/pages/index/index',
  login: '/pages/login/login',
  register: '/pages/register/register',
  profile: '/pages/profile/profile',
  publish: '/pages/publish/publish',
  mine: '/pages/my-listings/my-listings',
  edit: '/pages/edit/edit',
  detail: '/pages/detail/detail'
}

export function openLogin(destination = '') {
  const next = destination === routes.publish ? 'publish' : destination === routes.mine ? 'mine' : ''
  uni.navigateTo({ url: routes.login + '?next=' + next })
}

export function finishLogin(next) {
  if (next === 'publish') return uni.switchTab({ url: routes.publish })
  if (next === 'mine') return uni.redirectTo({ url: routes.mine })
  return uni.switchTab({ url: routes.profile })
}

export function openListing(id, edit = false) {
  uni.navigateTo({ url: (edit ? routes.edit : routes.detail) + '?id=' + encodeURIComponent(id) })
}

