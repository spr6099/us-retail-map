const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Supercluster = require('supercluster');
const Store = require('./models/Store');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/us-retail-map';

app.use(cors());
app.use(express.json());

// Initialize MongoDB connection
mongoose.connect(MONGODB_URI).then(() => {
    console.log('Connected to MongoDB');
}).catch(err => {
    console.error('MongoDB connection error:', err);
});

// Helper function to create GeoJSON from Store model
const createGeoJSON = (store) => ({
    type: 'Feature',
    properties: {
        id: store.storeId,
        brand_initial: store.brand_initial,
        status: store.status,
        state: store.state,
        city: store.city
    },
    geometry: {
        type: 'Point',
        coordinates: store.location.coordinates
    }
});

app.get('/api/markers', async (req, res) => {
    try {
        const { bbox, zoom, state, brand, status } = req.query;
        if (!bbox || !zoom) {
            return res.status(400).json({ error: 'bbox and zoom are required' });
        }

        const [w, s, e, n] = bbox.split(',').map(Number);
        const currentZoom = parseInt(zoom, 10);

        // Tier 1: State Aggregation (Zoom < 5)
        if (currentZoom < 5) {
            const matchStage = {};
            if (state) matchStage.state = state;
            if (brand) matchStage.brand_initial = brand;
            if (status) matchStage.status = status;

            const pipeline = [];
            if (Object.keys(matchStage).length > 0) {
                pipeline.push({ $match: matchStage });
            }

            pipeline.push({
                $group: {
                    _id: "$state",
                    count: { $sum: 1 },
                    avgLat: { $avg: { $arrayElemAt: ["$location.coordinates", 1] } },
                    avgLng: { $avg: { $arrayElemAt: ["$location.coordinates", 0] } }
                }
            });

            const statesData = await Store.aggregate(pipeline);

            const stateFeatures = statesData.map(state => ({
                type: 'Feature',
                properties: {
                    cluster: true,
                    state: state._id,
                    point_count: state.count,
                    point_count_abbreviated: state.count > 1000 ? `${(state.count / 1000).toFixed(1)}k` : state.count
                },
                geometry: {
                    type: 'Point',
                    coordinates: [state.avgLng, state.avgLat]
                }
            }));

            return res.json(stateFeatures);
        }

        // Tier 2 & 3: Regional Clusters and Street Level
        // Query points in the bounding box
        const query = {
            location: {
                $geoWithin: {
                    $box: [
                        [w, s],
                        [e, n]
                    ]
                }
            }
        };
        
        if (state) query.state = state;
        if (brand) query.brand_initial = brand;
        if (status) query.status = status;

        const storesInViewport = await Store.find(query).lean();

        const points = storesInViewport.map(createGeoJSON);

        // Use Supercluster for fast mid-zoom clustering
        // For very deep zooms, Supercluster naturally returns the individual points
        const index = new Supercluster({
            radius: 60,
            maxZoom: 16
        });

        index.load(points);

        const clusters = index.getClusters([w, s, e, n], currentZoom);

        res.json(clusters);
    } catch (error) {
        console.error('Error fetching markers:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
