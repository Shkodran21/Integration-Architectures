const express = require('express');
const PerformanceRecord = require('../models/PerformanceRecord');
const Salesman = require('../models/Salesman');
const router = express.Router();

// GET all performance records
router.get('/', async (req, res) => {
    try {
        const performances = await PerformanceRecord.find().populate('salesmanId', 'name firstname email');
        res.json(performances);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET all performance records for a specific salesman
router.get('/salesman/:salesmanId', async (req, res) => {
    try {
        const performances = await PerformanceRecord.find({ salesmanId: req.params.salesmanId }).populate('salesmanId', 'name firstname email');
        if (performances.length === 0) {
            return res.status(404).json({ message: 'No performance records found for this salesman' });
        }
        res.json(performances);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST add a new performance record
router.post('/', async (req, res) => {
    try {
        const salesman = await Salesman.findById(req.body.salesmanId);
        if (!salesman) {
            return res.status(400).json({ error: 'Invalid salesmanId. Salesman does not exist.' });
        }
        const newPerformance = new PerformanceRecord(req.body);
        const savedPerformance = await newPerformance.save();
        res.status(201).json(savedPerformance);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// PUT update a performance record
router.put('/:id', async (req, res) => {
    try {
        const updatedPerformance = await PerformanceRecord.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updatedPerformance) {
            return res.status(404).json({ message: 'Performance record not found' });
        }
        res.json(updatedPerformance);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// DELETE a performance record
router.delete('/:id', async (req, res) => {
    try {
        const deletedPerformance = await PerformanceRecord.findByIdAndDelete(req.params.id);
        if (!deletedPerformance) {
            return res.status(404).json({ message: 'Performance record not found' });
        }
        res.json({ message: 'Performance record deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
