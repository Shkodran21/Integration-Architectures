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
 *         content:
 *           application/json:
 *             example:
 *               - sid: 123
 *                 year: 2023
 *                 totalSales: 50000
 *                 customerSatisfaction: 4.8
 *                 createdAt: "2023-06-15T14:12:00Z"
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
 *         content:
 *           application/json:
 *             example:
 *               - sid: 123
 *                 year: 2023
 *                 totalSales: 50000
 *                 customerSatisfaction: 4.8
 *                 createdAt: "2023-06-15T14:12:00Z"
 */
router.get('/salesman/:sid', PerformanceController.getPerformancesBySalesmansid);

/**
 * @swagger
 * /performance_records:
 *   post:
 *     summary: "Create a new performance record"
 *     description: "Erstellt einen neuen Performance-Record."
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
 *     description: "Aktualisiert einen existierenden Performance-Record."
 *     tags: [Performance Records]
 *     parameters:
 *       - in: path
 *         name: sid
 *         required: true
 *         description: "Die ID des Salesman"
 *         schema:
 *           type: integer
 *       - in: path
 *         name: year
 *         required: true
 *         description: "Das Jahr des Performance-Records"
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
 *                 example: 55000
 *               customerSatisfaction:
 *                 type: number
 *                 example: 4.9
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
 *         description: "Die ID des Salesman"
 *         schema:
 *           type: integer
 *       - in: path
 *         name: year
 *         required: true
 *         description: "Das Jahr des Performance-Records"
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
 *         description: "Die ID des Salesman"
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: "Alle Performance-Records für diesen Salesman wurden gelöscht."
 */
router.delete('/:sid', PerformanceController.deleteManyPerformances);

module.exports = router;
