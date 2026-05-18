const mongoose = require('mongoose');

const storeSchema = new mongoose.Schema({
    storeId: String,
    brand_initial: String,
    state: String,
    city: String,
    status: String,
    location: {
        type: {
            type: String,
            enum: ['Point'],
            required: true
        },
        coordinates: {
            type: [Number], // [longitude, latitude]
            required: true
        }
    }
});

// Create a 2dsphere index for fast geospatial queries
storeSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Store', storeSchema);
