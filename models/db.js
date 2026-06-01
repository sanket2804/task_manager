const mongoose = require('mongoose');

// Connect Database
mongoose.connect('mongodb://localhost:27017/task-manager')
.then(console.log('MongoDB Connected'))
.catch(err => console.log(err));