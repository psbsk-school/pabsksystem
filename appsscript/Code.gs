/**
 * bskpa-system — Web App router
 * Frontend (GitHub Pages) เรียกผ่าน ?action=... (GET) หรือ POST JSON {action,...}
 */

function doGet(e) {
  var p = (e && e.parameter) || {};
  return handleAction_(p.action || 'health', p);
}

function doPost(e) {
  var b = {};
  try {
    b = (e && e.postData) ? JSON.parse(e.postData.contents) : {};
  } catch (err) {
    return fail_('JSON ไม่ถูกต้อง: ' + String(err));
  }
  return handleAction_(b.action, b);
}

function handleAction_(action, b) {
  try {
    switch (action) {
      case 'health':
        return ok_({ service: 'bskpa-api', version: '2026-11-28.10-phase2e', at: new Date().toISOString() });

      case 'files':
        return ok_({ files: listDriveFiles_() });

      /* ---- auth ---- */
      case 'login':
        return apiLogin_(b);
      case 'me':
        return apiMe_(b);
      case 'logout':
        return apiLogout_(b);

      /* ---- personnel ---- */
      case 'userList':
        requireAuth_(b, ['admin', 'staff', 'director', 'deputy']);
        return apiUserList_(b);
      case 'userGet':
        requireAuth_(b, ['admin', 'staff']);
        return apiUserGet_(b);
      case 'userSave':
        return apiUserSave_(b, requireAuth_(b, ['admin']));
      case 'userDelete':
        return apiUserDelete_(b, requireAuth_(b, ['admin']));

      /* ---- committee ---- */
      case 'committeeList':
        requireAuth_(b, ['admin', 'staff', 'director', 'deputy']);
        return apiCommitteeList_(b);
      case 'committeeGet':
        requireAuth_(b, ['admin', 'staff']);
        return apiCommitteeGet_(b);
      case 'committeeSave':
        return apiCommitteeSave_(b, requireAuth_(b, ['admin']));
      case 'committeeDelete':
        return apiCommitteeDelete_(b, requireAuth_(b, ['admin']));
      case 'signature':
        requireAuth_(b);
        return apiSignature_(b);

      /* ---- settings / fiscal ---- */
      case 'settingsList':
        requireAuth_(b);
        return apiSettingsList_();
      case 'settingSave':
        requireAuth_(b, ['admin']);
        return apiSettingSave_(b);
      case 'fiscalList':
        requireAuth_(b);
        return apiFiscalList_();
      case 'fiscalSave':
        requireAuth_(b, ['admin']);
        return apiFiscalSave_(b);
      case 'fiscalActivate':
        requireAuth_(b, ['admin']);
        return apiFiscalActivate_(b);
      case 'fiscalToggle':
        requireAuth_(b, ['admin']);
        return apiFiscalToggle_(b);
      case 'fiscalDelete':
        requireAuth_(b, ['admin']);
        return apiFiscalDelete_(b);

      /* ---- PA submission ---- */
      case 'paGet':
        return apiPaGet_(b, requireAuth_(b, ['teacher', 'deputy']));
      case 'paSave':
        return apiPaSave_(b, requireAuth_(b, ['teacher', 'deputy']));
      case 'paTracking':
        requireAuth_(b, ['admin', 'staff']);
        return apiPaTracking_(b);

      /* ---- Phase 2B: แต่งตั้ง + ประเมิน + ดูผล ---- */
      case 'assignmentData':
        requireAuth_(b, ['admin', 'staff']);
        return apiAssignmentData_();
      case 'assignmentSaveSlots':
        requireAuth_(b, ['admin', 'staff']);
        return apiAssignmentSaveSlots_(b);
      case 'assignmentClear':
        requireAuth_(b, ['admin', 'staff']);
        return apiAssignmentClear_(b);
      case 'assignmentSaveOne':
        requireAuth_(b, ['admin', 'staff']);
        return apiAssignmentSaveOne_(b);
      case 'assignmentSaveBulk':
        requireAuth_(b, ['admin', 'staff']);
        return apiAssignmentSaveBulk_(b);
      case 'committeeTasks':
        return apiCommitteeTasks_(b, requireAuth_(b, ['committee']));
      case 'evalGet':
        return apiEvalGet_(b, requireAuth_(b, ['committee']));
      case 'evalSave':
        return apiEvalSave_(b, requireAuth_(b, ['committee']));
      case 'resultsGet':
        return apiResultsGet_(b, requireAuth_(b, ['teacher', 'deputy']));

      /* ---- Phase 2C: องค์ประกอบที่ 2 ---- */
      case 'comp2Data':
        requireAuth_(b, ['admin', 'staff']);
        return apiComp2Data_();
      case 'comp2AssignAdd':
        requireAuth_(b, ['admin', 'staff']);
        return apiComp2AssignAdd_(b);
      case 'comp2AssignDelete':
        requireAuth_(b, ['admin', 'staff']);
        return apiComp2AssignDelete_(b);
      case 'comp2AssignBulk':
        requireAuth_(b, ['admin', 'staff']);
        return apiComp2AssignBulk_(b);
      case 'comp2MyTasks':
        return apiComp2MyTasks_(b, requireAuth_(b, C2_EVALUATE_ROLES));
      case 'comp2Save':
        return apiComp2Save_(b, requireAuth_(b, C2_EVALUATE_ROLES));
      case 'comp2Overview':
        requireAuth_(b, ['admin', 'staff']);
        return apiComp2Overview_(b);
      case 'comp2MyResult':
        return apiComp2MyResult_(b, requireAuth_(b, ['teacher', 'deputy']));

      /* ---- Phase 2D: องค์ประกอบที่ 3 ---- */
      case 'comp3Data':
        requireAuth_(b, ['admin', 'staff']);
        return apiComp3Data_();
      case 'comp3AssignAdd':
        requireAuth_(b, ['admin', 'staff']);
        return apiComp3AssignAdd_(b);
      case 'comp3AssignDelete':
        requireAuth_(b, ['admin', 'staff']);
        return apiComp3AssignDelete_(b);
      case 'comp3AssignBulk':
        requireAuth_(b, ['admin', 'staff']);
        return apiComp3AssignBulk_(b);
      case 'comp3MyTasks':
        return apiComp3MyTasks_(b, requireAuth_(b, C3_EVALUATE_ROLES));
      case 'comp3Save':
        return apiComp3Save_(b, requireAuth_(b, C3_EVALUATE_ROLES));
      case 'comp3Overview':
        requireAuth_(b, ['admin', 'staff']);
        return apiComp3Overview_(b);
      case 'comp3MyResult':
        return apiComp3MyResult_(b, requireAuth_(b, ['teacher', 'deputy']));

      /* ---- Phase 2E: รายงาน (read-only) ---- */
      case 'reportData':
        requireAuth_(b, ['admin', 'staff']);
        return apiReportData_(b);

      /* ---- admin diagnostics ---- */
      case 'adminCounts':
        requireAuth_(b, ['admin']);
        return ok_({ counts: adminCounts_() });

      /* ---- one-time migration / admin append import ---- */
      case 'adminImport':
        return apiAdminImport_(b);
      case 'adminUpsert':
        return apiAdminUpsert_(b, requireAuth_(b, ['admin']));

      default:
        return fail_('ไม่พบ action: ' + clean_(action), 404);
    }
  } catch (err) {
    var msg = err && err.message ? err.message : String(err);
    var code = err && err.code ? err.code : 500;
    return fail_(msg, code);
  }
}
