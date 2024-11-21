const express = require('express');
const PerformanceRecord = require('../models/PerformanceRecord');
const router = express.Router();

// GET all performances
router.get('/', async (req, res) => {
    try {
        const performances = await PerformanceRecord.find().populate('salesmanId');
        res.json(performances);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST new performance
router.post('/', async (req, res) => {
    try {
        const newPerformance = new PerformanceRecord(req.body);
        const savedPerformance = await newPerformance.save();
        res.status(201).json(savedPerformance);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// PUT - Update a social performance record
router.put('/:id', async (req, res) => {
    try {
        const updatedPerformance = await PerformanceRecord.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updatedPerformance) {
            return res.status(404).json({ message: 'Social Performance record not found' });
        }
        res.json(updatedPerformance);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// DELETE - Remove a social performance record
router.delete('/:id', async (req, res) => {
    try {
        const deletedPerformance = await PerformanceRecord.findByIdAndDelete(req.params.id);
        if (!deletedPerformance) {
            return res.status(404).json({ message: 'Social Performance record not found' });
        }
        res.json({ message: 'Social Performance record deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


module.exports = router;
