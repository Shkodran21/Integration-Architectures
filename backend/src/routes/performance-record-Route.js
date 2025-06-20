/**
 * @swagger
 * tags:
 *   name: Performance Records
 *   description: "Verwaltung von Performance Records"
 */

const express = require('express');
const PerformanceController = require('../controller/performance-record-controller');
const router = express.Router();

/**
 * @swagger
 * /performance_records:
 *   get:
 *     summary: "Get all performance records"
 *     description: "Ruft alle Performance-Records ab."
 *     tags: [Performance Records]
 *     responses:
 *       200:
 *         description: "Liste aller Performance-Records."
 */
router.get('/', PerformanceController.getAllPerformances);

/**
 * @swagger
 * /performance_records/salesman/{sid}:
 *   get:
 *     summary: "Get performance records for a specific salesman"
 *     description: "Ruft alle Performance-Records für einen bestimmten Salesman ab."
 *     tags: [Performance Records]
 *     parameters:
 *       - in: path
 *         name: sid
 *         required: true
 *         description: "Die ID des Salesman"
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: "Performance-Records für den gegebenen Salesman."
 */
router.get('/salesman/:sid', PerformanceController.getPerformancesBySalesmansid);

/**
 * @swagger
 * /performance_records:
 *   post:
 *     summary: "Create a new performance record"
 *     description: "Erstellt einen neuen Performance-Record. Berechnet automatisch Bonuswerte."
 *     tags: [Performance Records]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               sid:
 *                 type: integer
 *                 example: 123
 *               year:
 *                 type: integer
 *                 example: 2023
 *               totalSales:
 *                 type: number
 *                 example: 50000
 *               customerSatisfaction:
 *                 type: number
 *                 example: 4.8
 *               remarks:
 *                 type: string
 *                 example: "Sehr gute Kundenbindung im Q4"
 *     responses:
 *       201:
 *         description: "Performance-Record erfolgreich erstellt."
 */
router.post('/', PerformanceController.createPerformance);

/**
 * @swagger
 * /performance_records/{sid}/{year}:
 *   put:
 *     summary: "Update a performance record"
 *     description: "Aktualisiert einen existierenden Performance-Record mit automatischer Bonusneuberechnung."
 *     tags: [Performance Records]
 *     parameters:
 *       - in: path
 *         name: sid
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: year
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               totalSales:
 *                 type: number
 *                 example: 60000
 *               customerSatisfaction:
 *                 type: number
 *                 example: 4.9
 *               remarks:
 *                 type: string
 *                 example: "Rekordjahr für Neukunden"
 *     responses:
 *       200:
 *         description: "Performance-Record erfolgreich aktualisiert."
 */
router.put('/:sid/:year', PerformanceController.updatePerformance);

/**
 * @swagger
 * /performance_records/{sid}/{year}:
 *   delete:
 *     summary: "Delete a single performance record"
 *     description: "Löscht einen bestimmten Performance-Record anhand von sid und Jahr."
 *     tags: [Performance Records]
 *     parameters:
 *       - in: path
 *         name: sid
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: year
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: "Performance-Record erfolgreich gelöscht."
 */
router.delete('/:sid/:year', PerformanceController.deleteOnePerformance);

/**
 * @swagger
 * /performance_records/{sid}:
 *   delete:
 *     summary: "Delete all performance records for a specific salesman"
 *     description: "Löscht alle Performance-Records für einen bestimmten Salesman."
 *     tags: [Performance Records]
 *     parameters:
 *       - in: path
 *         name: sid
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: "Alle Performance-Records für diesen Salesman wurden gelöscht."
 */
router.delete('/:sid', PerformanceController.deleteManyPerformances);

module.exports = router;
