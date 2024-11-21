const express = require('express');
const Salesman = require('../models/Salesman');
const router = express.Router();

// GET all salesmen
router.get('/', async (req, res) => {
    try {
        const salesmen = await Salesman.find();
        res.json(salesmen);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST new salesman
router.post('/', async (req, res) => {
    try {
        const newSalesman = new Salesman(req.body);
        const savedSalesman = await newSalesman.save();
        res.status(201).json(savedSalesman);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// PUT - Update a salesman
router.put('/:id', async (req, res) => {
    try {
        const updatedSalesman = await Salesman.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updatedSalesman) {
            return res.status(404).json({ message: 'Salesman not found' });
        }
        res.json(updatedSalesman);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// DELETE - Remove a salesman
router.delete('/:id', async (req, res) => {
    try {
        const deletedSalesman = await Salesman.findByIdAndDelete(req.params.id);
        if (!deletedSalesman) {
            return res.status(404).json({ message: 'Salesman not found' });
        }
        res.json({ message: 'Salesman deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


module.exports = router;
