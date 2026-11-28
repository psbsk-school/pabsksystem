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
        return ok_({ service: 'bskpa-api', version: '2026-11-28.13-staff-grants', at: new Date().toISOString() });

      case 'files':
        return ok_({ files: listDriveFiles_() });

      /* ---- auth ---- */
      case 'login':
        return apiLogin_(b);
      case 'me':
        return apiMe_(b);
      case 'logout':
        return apiLogout_(b);

      /* ---- Phase 2F: โปรไฟล์ / เปลี่ยนรหัส / audit ---- */
      case 'profile':
        return apiProfileGet_(requireAuth_(b));
      case 'profileSave':
        return apiProfileSave_(b, requireAuth_(b));
      case 'passwordChange':
        return apiPasswordChange_(b, requireAuth_(b));
      case 'auditList':
        requireAuth_(b, ['admin']);
        return apiAuditList_();

      /* ---- Phase 2G: ประเมินตนเอง (PA 18 ข้อ) ---- */
      case 'selfGet':
        return apiSelfGet_(b, requireAuth_(b, SELF_ROLES));
      case 'selfSave':
        return apiSelfSave_(b, requireAuth_(b, SELF_ROLES));

      /* ---- personnel (admin หรือ staff ที่ได้รับแต่งตั้งเท่านั้น) ---- */
      case 'userList': {
        const actor = requireAuth_(b, ['admin', 'staff']);
        return apiUserList_(b, actor);
      }
      case 'userGet': {
        const actor = requireAuth_(b, ['admin', 'staff']);
        return apiUserGet_(b, actor);
      }
      case 'userSave': {
        const actor = requireAuth_(b, ['admin', 'staff']);
        const res = apiUserSave_(b, actor);
        audit_('userSave', actor, actor.role + ' บันทึกบุคลากร #' + clean_(b.id));
        return res;
      }
      case 'userDelete': {
        const actor = requireAuth_(b, ['admin']);
        const res = apiUserDelete_(b, actor);
        audit_('userDelete', actor, 'ลบบุคลากร #' + clean_(b.id));
        return res;
      }

      /* ---- committee (admin หรือ staff ที่ได้รับแต่งตั้งเท่านั้น) ---- */
      case 'committeeList': {
        const actor = requireAuth_(b, ['admin', 'staff']);
        return apiCommitteeList_(b, actor);
      }
      case 'committeeGet': {
        const actor = requireAuth_(b, ['admin', 'staff']);
        return apiCommitteeGet_(b, actor);
      }
      case 'committeeSave': {
        const actor = requireAuth_(b, ['admin', 'staff']);
        const res = apiCommitteeSave_(b, actor);
        audit_('committeeSave', actor, actor.role + ' บันทึกกรรมการ #' + clean_(b.id));
        return res;
      }
      case 'committeeDelete': {
        const actor = requireAuth_(b, ['admin']);
        const res = apiCommitteeDelete_(b, actor);
        audit_('committeeDelete', actor, 'ลบกรรมการ #' + clean_(b.id));
        return res;
      }
      case 'signature':
        requireAuth_(b, ['admin', 'staff']);
        return apiSignature_(b);

      /* ---- settings / fiscal ---- */
      case 'settingsList':
        requireAuth_(b);
        return apiSettingsList_();
      case 'settingSave': {
        const actor = requireAuth_(b, ['admin']);
        const res = apiSettingSave_(b);
        audit_('settingSave', actor, 'ตั้งค่า ' + clean_(b.k));
        return res;
      }
      case 'fiscalList':
        requireAuth_(b);
        return apiFiscalList_();
      case 'fiscalSave': {
        const actor = requireAuth_(b, ['admin']);
        const res = apiFiscalSave_(b);
        audit_('fiscalSave', actor, 'บันทึกปีงบ ' + clean_(b.year_name));
        return res;
      }
      case 'fiscalActivate': {
        const actor = requireAuth_(b, ['admin']);
        const res = apiFiscalActivate_(b);
        audit_('fiscalActivate', actor, 'ตั้งปีงบ #' + clean_(b.id) + ' เป็น active');
        return res;
      }
      case 'fiscalToggle': {
        const actor = requireAuth_(b, ['admin']);
        const res = apiFiscalToggle_(b);
        audit_('fiscalToggle', actor, 'สวิตช์ ' + clean_(b.field) + ' ปีงบ #' + clean_(b.id));
        return res;
      }
      case 'fiscalDelete': {
        const actor = requireAuth_(b, ['admin']);
        const res = apiFiscalDelete_(b);
        audit_('fiscalDelete', actor, 'ลบปีงบ #' + clean_(b.id));
        return res;
      }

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

      /* ---- admin diagnostics + Phase 2H staff grants ---- */
      case 'adminCounts':
        requireAuth_(b, ['admin']);
        return ok_({ counts: adminCounts_() });
      case 'grantList': {
        const actor = requireAuth_(b, ['admin']);
        return apiGrantList_(b, actor);
      }
      case 'grantAdd': {
        const actor = requireAuth_(b, ['admin']);
        const res = apiGrantAdd_(b, actor);
        audit_('grantAdd', actor, 'ให้ staff #' + clean_(b.staff_id) + ' จัดการ #' +
          clean_(b.target_id) + ' (' + clean_(b.scope) + ')');
        return res;
      }
      case 'grantRemove': {
        const actor = requireAuth_(b, ['admin']);
        const res = apiGrantRemove_(b);
        audit_('grantRemove', actor, 'ถอนสิทธิ์ #' + clean_(b.id));
        return res;
      }

      /* ---- one-time migration / admin append import ---- */
      case 'adminImport':
        return apiAdminImport_(b);
      case 'adminUpsert': {
        const actor = requireAuth_(b, ['admin']);
        const res = apiAdminUpsert_(b, actor);
        audit_('adminUpsert', actor, 'นำเข้า ' + clean_(b.table) + ' (' +
          (Array.isArray(b.rows) ? b.rows.length : 0) + ' แถว)');
        return res;
      }

      default:
        return fail_('ไม่พบ action: ' + clean_(action), 404);
    }
  } catch (err) {
    var msg = err && err.message ? err.message : String(err);
    var code = err && err.code ? err.code : 500;
    return fail_(msg, code);
  }
}
