const mongoose = require('mongoose');

const submission = new mongoose.Schema({
    source_code: {
        type: String,
        required: true
    },
    language_id: {
        type: Number,
        required: true
    },
    language_name: {
        type: String,
        required: false
    },
    stdin: {
        type: String,
        required: false
    },
    expected_output: {
        type: String,
        required: false
    },
    status: {
        type: Number,
        required: false //passed or not
    },
    stdout: {
        type: String,
        required: false
    },
    mid: {
        type:String,
        required: true
    },
    question_id: {
        type:String,
        required: true
    },
    runtime: {
        type: String,  
    },
    by :{ 
        type: String,
        required: true
    }
}, { timestamps: true })

const Submissions = mongoose.model("submissions", submission);

module.exports = Submissions;