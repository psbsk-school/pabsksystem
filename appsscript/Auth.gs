/**
 * bskpa-system — Auth
 * ใช้Sheet `sessions` เก็บ token แทน PHP session
 */

function apiLogin_(b) {
  var username = clean_(b.username);
  var password = String(b.password === undefined || b.password === null ? '' : b.password);
  if (!username || !password) throw new ApiError_('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน');

  var users = table_('users', CFG.USER_HEADERS);
  var found = null;
  for (var i = 0; i < users.length; i++) {
    if (clean_(users[i].username) === username) { found = users[i]; break; }
  }
  if (!found) throw new ApiError_('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
  if (clean_(found.status) !== 'active') throw new ApiError_('บัญชีนี้ถูกระงับการใช้งาน');
  if (clean_(found.password) !== hashPw_(password, username)) {
    throw new ApiError_('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
  }
  if (CFG.ROLES.indexOf(clean_(found.role)) === -1) {
    throw new ApiError_('บทบาทผู้ใช้ไม่ถูกต้อง');
  }

  cleanupSessions_();
  var token = randomToken_();
  var now = Date.now();
  appendRec_('sessions', CFG.SESSION_HEADERS, {
    token: token,
    user_id: found.id,
    role: found.role,
    name: fullName_(found),
    expires_at: new Date(now + CFG.SESSION_HOURS * 3600 * 1000).toISOString(),
    created_at: new Date(now).toISOString()
  });

  return ok_({ token: token, user: withManagerFlag_(found) });
}

function requireAuth_(b, roles) {
  var token = clean_(b.token);
  if (!token) throw new ApiError_('ไม่ได้เข้าสู่ระบบ กรุณาเข้าสู่ระบบใหม่', 401);

  var sessions = table_('sessions', CFG.SESSION_HEADERS);
  var s = null;
  for (var i = 0; i < sessions.length; i++) {
    if (clean_(sessions[i].token) === token) { s = sessions[i]; break; }
  }
  if (!s) throw new ApiError_('เซสชันไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่', 401);
  var exp = new Date(s.expires_at).getTime();
  if (!exp || exp < Date.now()) throw new ApiError_('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่', 401);

  var u = getRec_('users', CFG.USER_HEADERS, 'id', s.user_id);
  if (!u || clean_(u.status) !== 'active') {
    throw new ApiError_('บัญชีนี้ไม่สามารถใช้งานได้', 401);
  }
  var pub = publicUser_(u);
  if (roles && roles.indexOf(pub.role) === -1) {
    throw new ApiError_('คุณไม่มีสิทธิ์ทำรายการนี้', 403);
  }
  return pub;
}

function apiMe_(b) {
  var u = requireAuth_(b);
  return ok_({ user: withManagerFlag_(u) });
}

function apiLogout_(b) {
  var token = clean_(b.token);
  if (token) deleteRec_('sessions', CFG.SESSION_HEADERS, 'token', token);
  return ok_({});
}

function cleanupSessions_() {
  var rows = table_('sessions', CFG.SESSION_HEADERS);
  var now = Date.now();
  rows.forEach(function (s) {
    var exp = new Date(s.expires_at).getTime();
    if (!exp || exp < now) deleteRec_('sessions', CFG.SESSION_HEADERS, 'token', s.token);
  });
}
