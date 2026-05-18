const mongoose = require('mongoose');
const fs = require('fs');
const csv = require('csv-parser');
const Store = require('./models/Store');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/us-retail-map';

const seedDatabase = async () => {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB.');

        // Clear existing data
        await Store.deleteMany({});
        console.log('Cleared existing stores.');

        const stores = [];

        fs.createReadStream('my_pois.csv')
            .pipe(csv())
            .on('data', (row) => {
                const lat = parseFloat(row.latitude);
                const lng = parseFloat(row.longitude);

                if (!isNaN(lat) && !isNaN(lng)) {
                    stores.push({
                        storeId: row.id,
                        brand_initial: row.brand_name || row.brand_initial,
                        state: row.state,
                        city: row.city,
                        status: row.status,
                        location: {
                            type: 'Point',
                            coordinates: [lng, lat]
                        }
                    });
                }
            })
            .on('end', async () => {
                console.log(`Parsed ${stores.length} records. Inserting into DB...`);
                
                // Insert in batches if very large, but 20k is fine for insertMany
                await Store.insertMany(stores);
                console.log('Successfully seeded database!');
                
                mongoose.disconnect();
            });

    } catch (error) {
        console.error('Error seeding database:', error);
        mongoose.disconnect();
    }
};

seedDatabase();
