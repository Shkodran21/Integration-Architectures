const mongoose = require('mongoose');

const SalesmanSchema = new mongoose.Schema({
    sid: {type: Number, required: true}, //Identifier
    name: {type: String, required: true},
    firstname: {type: String, required: true},
    email: {type: String, required: true},
    createdAt: {type: Date, default: Date.now},
});

module.exports = mongoose.model('Salesman', SalesmanSchema, 'salesman');
