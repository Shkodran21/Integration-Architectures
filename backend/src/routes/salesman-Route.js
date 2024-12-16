/**
 * @swagger
 * tags:
 *   name: Salesmen
 *   description: "Verwaltung von Salesman-Daten"
 */

const express = require('express');
const SalesmanController = require('../controller/salesman-controller');
const router = express.Router();

/**
 * @swagger
 * /salesmen:
 *   get:
 *     summary: "Get all salesmen"
 *     description: "Ruft alle Salesman-Daten ab."
 *     tags: [Salesmen]
 *     responses:
 *       200:
 *         description: "Liste aller Salesman-Daten."
 *         content:
 *           application/json:
 *             example:
 *               - sID: 101
 *                 name: "Müller"
 *                 firstname: "Hans"
 *                 email: "hans.mueller@example.com"
 *                 createdAt: "2023-06-15T14:12:00Z"
 */
router.get('/', SalesmanController.getAllSalesmen);

/**
 * @swagger
 * /salesmen/{sID}:
 *   get:
 *     summary: "Get a specific salesman by ID"
 *     description: "Ruft die Informationen eines bestimmten Salesman über seine sID ab."
 *     tags: [Salesmen]
 *     parameters:
 *       - in: path
 *         name: sID
 *         required: true
 *         description: "Die ID des Salesman"
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: "Salesman-Daten gefunden."
 *         content:
 *           application/json:
 *             example:
 *               sID: 101
 *               name: "Müller"
 *               firstname: "Hans"
 *               email: "hans.mueller@example.com"
 *               createdAt: "2023-06-15T14:12:00Z"
 *       404:
 *         description: "Salesman nicht gefunden."
 */
router.get('/:sID', SalesmanController.getSalesmanBySID);

/**
 * @swagger
 * /salesmen:
 *   post:
 *     summary: "Create a new salesman"
 *     description: "Erstellt einen neuen Salesman-Datensatz."
 *     tags: [Salesmen]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               sID:
 *                 type: integer
 *                 example: 102
 *               name:
 *                 type: string
 *                 example: "Schmidt"
 *               firstname:
 *                 type: string
 *                 example: "Anna"
 *               email:
 *                 type: string
 *                 example: "anna.schmidt@example.com"
 *     responses:
 *       201:
 *         description: "Salesman erfolgreich erstellt."
 */
router.post('/', SalesmanController.createSalesman);

/**
 * @swagger
 * /salesmen/{sID}:
 *   put:
 *     summary: "Update a specific salesman"
 *     description: "Aktualisiert die Informationen eines bestimmten Salesman."
 *     tags: [Salesmen]
 *     parameters:
 *       - in: path
 *         name: sID
 *         required: true
 *         description: "Die ID des Salesman"
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Schmidt"
 *               firstname:
 *                 type: string
 *                 example: "Anna"
 *               email:
 *                 type: string
 *                 example: "anna.schmidt@example.com"
 *     responses:
 *       200:
 *         description: "Salesman erfolgreich aktualisiert."
 */
router.put('/:sID', SalesmanController.updateSalesman);

/**
 * @swagger
 * /salesmen/{sID}:
 *   delete:
 *     summary: "Delete a specific salesman"
 *     description: "Löscht die Daten eines bestimmten Salesman."
 *     tags: [Salesmen]
 *     parameters:
 *       - in: path
 *         name: sID
 *         required: true
 *         description: "Die ID des Salesman"
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: "Salesman erfolgreich gelöscht."
 *       404:
 *         description: "Salesman nicht gefunden."
 */
router.delete('/:sID', SalesmanController.deleteSalesman);

module.exports = router;
