const router = require('express').Router();
const ctrl = require('../controller/performance-record-controller');
const { checkAuthorization } = require('../middlewares/auth-middleware');

// Basis-Mount in app.js: app.use('/api/performance-record', router)
// => Hier KEIN /performance-record mehr voranstellen!

/* READ */
router.get('/', ctrl.getAll);
router.get('/salesman/:sid', ctrl.getBySalesman);
router.get('/me', checkAuthorization(['SALES']), (req, res, next) => {
    const sid = (req.user && (req.user.sid ?? req.user.salesmanSid))
        ?? (req.session?.user && (req.session.user.sid ?? req.session.user.salesmanSid));
    if (sid == null) return res.status(404).json({ error: 'Keine sid in der Session gefunden' });
    req.params.sid = String(sid);
    return ctrl.getBySalesman(req, res, next);
});

/* CREATE / UPDATE */
router.post('/', checkAuthorization(['HR','CEO']), ctrl.create);
router.patch('/:sid/:year', checkAuthorization(['HR','CEO']), ctrl.update);

/* COMPUTATIONS */
router.post('/:sid/:year/recalculate-sales', checkAuthorization(['HR','CEO']), ctrl.recomputeSalesBonus);
router.patch('/:sid/:year/satisfaction',     checkAuthorization(['HR','CEO']), ctrl.setCustomerSatisfaction);

/* DELETE */
router.delete('/:sid/:year', checkAuthorization(['HR','CEO']), ctrl.deleteOne);
router.delete('/:sid',       checkAuthorization(['HR','CEO']), ctrl.deleteMany);

/* CEO FLOW */
router.post('/:sid/:year/approve', checkAuthorization(['CEO']),  ctrl.ceoApprove);
router.post('/:sid/:year/push',    checkAuthorization(['CEO']),  ctrl.ceoWriteback);

/* N_FR4: SALESMAN */
router.post('/:sid/:year/confirm', checkAuthorization(['SALES']), ctrl.salesmanConfirm);
router.post('/:sid/:year/reject',  checkAuthorization(['SALES']), ctrl.salesmanReject);

/* N_FR4: HR RESET */
router.post('/:sid/:year/hr-reset', checkAuthorization(['HR']), ctrl.hrResetAfterReject);

module.exports = router;
