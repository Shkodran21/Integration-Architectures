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
 * /performance-records:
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
 *               - sID: 123
 *                 year: 2023
 *                 totalSales: 50000
 *                 customerSatisfaction: 4.8
 *                 createdAt: "2023-06-15T14:12:00Z"
 */
router.get('/', PerformanceController.getAllPerformances);

/**
 * @swagger
 * /performance-records/salesman/{sID}:
 *   get:
 *     summary: "Get performance records for a specific salesman"
 *     description: "Ruft alle Performance-Records für einen bestimmten Salesman ab."
 *     tags: [Performance Records]
 *     parameters:
 *       - in: path
 *         name: sID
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
 *               - sID: 123
 *                 year: 2023
 *                 totalSales: 50000
 *                 customerSatisfaction: 4.8
 *                 createdAt: "2023-06-15T14:12:00Z"
 */
router.get('/salesman/:sID', PerformanceController.getPerformancesBySalesmanSID);

/**
 * @swagger
 * /performance-records:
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
 *               sID:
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
 * /performance-records/{sID}/{year}:
 *   put:
 *     summary: "Update a performance record"
 *     description: "Aktualisiert einen existierenden Performance-Record."
 *     tags: [Performance Records]
 *     parameters:
 *       - in: path
 *         name: sID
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
router.put('/:sID/:year', PerformanceController.updatePerformance);

/**
 * @swagger
 * /performance-records/{sID}/{year}:
 *   delete:
 *     summary: "Delete a single performance record"
 *     description: "Löscht einen bestimmten Performance-Record anhand von sID und Jahr."
 *     tags: [Performance Records]
 *     parameters:
 *       - in: path
 *         name: sID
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
router.delete('/:sID/:year', PerformanceController.deleteOnePerformance);

/**
 * @swagger
 * /performance-records/{sID}:
 *   delete:
 *     summary: "Delete all performance records for a specific salesman"
 *     description: "Löscht alle Performance-Records für einen bestimmten Salesman."
 *     tags: [Performance Records]
 *     parameters:
 *       - in: path
 *         name: sID
 *         required: true
 *         description: "Die ID des Salesman"
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: "Alle Performance-Records für diesen Salesman wurden gelöscht."
 */
router.delete('/:sID', PerformanceController.deleteManyPerformances);

module.exports = router;
