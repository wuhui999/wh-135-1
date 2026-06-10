const ROLE_PERMISSIONS = {
  admin: {
    users: ['list', 'get', 'create', 'update', 'delete'],
    horses: ['list', 'get', 'create', 'update', 'delete'],
    health: ['list', 'get', 'create', 'update', 'rest'],
    courses: ['list', 'get', 'create'],
    schedules: ['list', 'get', 'create', 'update', 'delete'],
    bookings: ['list', 'get', 'create', 'update', 'delete'],
    maintenance: ['list', 'get', 'create', 'update', 'due'],
  },
  instructor: {
    users: [],
    horses: ['list', 'get'],
    health: ['list', 'get', 'create', 'update', 'rest'],
    courses: ['list', 'get'],
    schedules: ['list', 'get', 'create', 'update', 'delete'],
    bookings: ['list', 'get'],
    maintenance: ['list', 'get'],
  },
  groom: {
    users: [],
    horses: ['list', 'get'],
    health: ['list', 'get', 'create', 'update', 'rest'],
    courses: ['list', 'get'],
    schedules: ['list', 'get'],
    bookings: [],
    maintenance: ['list', 'get', 'create', 'update', 'due'],
  },
  member: {
    users: [],
    horses: ['list', 'get'],
    health: [],
    courses: ['list', 'get'],
    schedules: ['list', 'get'],
    bookings: ['list', 'get', 'create', 'update', 'delete'],
    maintenance: [],
  },
}

const MENU_PERMISSIONS = {
  '/dashboard': ['admin', 'instructor', 'groom', 'member'],
  '/horses': ['admin', 'instructor', 'groom', 'member'],
  '/health': ['admin', 'instructor', 'groom'],
  '/courses': ['admin', 'instructor', 'groom', 'member'],
  '/schedules': ['admin', 'instructor', 'groom', 'member'],
  '/bookings': ['admin', 'instructor', 'member'],
  '/maintenance': ['admin', 'instructor', 'groom'],
  '/users': ['admin'],
}

export const hasPermission = (role, resource, action) => {
  const perms = ROLE_PERMISSIONS[role]?.[resource] || []
  return perms.includes(action)
}

export const canAccessRoute = (role, route) => {
  const allowed = MENU_PERMISSIONS[route] || []
  return allowed.includes(role)
}

export const getFilteredMenus = (role, menus) => {
  return menus.filter((menu) => canAccessRoute(role, menu.key))
}

export const getCurrentUser = () => {
  const user = localStorage.getItem('currentUser')
  return user ? JSON.parse(user) : null
}

export const getUserRole = () => {
  const user = getCurrentUser()
  return user?.role || null
}
