const express = require('express');
const app = express();
const cors  = require('cors');
const port = 9000;
const Redis = require('ioredis');
const connectDB = require('./mclient');
const base64 = require('base-64');
const Submissions = require('./models/submissions')

connectDB();

const writeClient = new Redis()
writeClient.on("error" ,(err) => console.log("writeClient error" + err))
writeClient.on("connect", () => console.log("writeClient connected "))

app.use(cors({
    origin: '*'
}));

app.use(express.json());
app.get('/', (req, res) => {
    res.send('Hello World!');
})

app.post('/submit', async (req, res) => {

    console.log(req.body);
    const {sida, sidb, pid, mid, code, stdin, expOutput, qid} = req.body;
    const subm = await Submissions.findOne({mid: mid, question_id: qid, status: 3, by: pid})
    console.log(subm)
    if(subm) {
        //the questoin was previously sloved....
        return res.json({message: 'already solved'});
    }
    
    const callback_url = `https://75c22fcb79f6.ngrok-free.app/update_submission?sida=${req.body.sida}&sidb=${req.body.sidb}&pid=${req.body.pid}&mid=${req.body.mid}&qid=${req.body.qid}`;
    const payload = JSON.stringify({
            language_id: 52,
            source_code: req.body.code,
            stdin: req.body.stdin,
            expected_output: req.body.expOutput,
            callback_url
    })
    
    console.log(payload);
    
    const url = 'https://judge0-ce.p.rapidapi.com/submissions?base64_encoded=false&wait=false&fields=*';
    const options = {
    method: 'POST',
    headers: {
        'x-rapidapi-key': '5c17bc744emsha76166109c0cab6p1bfe63jsn3794aa24a746',
        'x-rapidapi-host': 'judge0-ce.p.rapidapi.com',
        'Content-Type': 'application/json'
    },
   body : payload
    };

    try {
        const response = await fetch(url, options);
        const result = await response.text();
        console.log(result);
    } catch (error) {
        console.error(error);
    }

    res.json({message: 'Submission received'});
})

app.put('/update_submission', async (req, res) => {
    const { sida, sidb, pid, mid, qid } = req.query;
    //update the record in mongodb
    //send the response to the users
    //if the solution is accepted, send the sida that inc your point
    //and for sidb create a message of inc opponent point
    //if failed then only update the OP
    console.log(sida, sidb, pid, mid );
    
    console.log(req.body);
    let {language, source_code,time, stderr, stdout, compile_output, expected_output,message, status, stdin} = req.body;

    if(req.body.status?.description === "Accepted") {
        //channl, key
        await writeClient.publish('passed_inc_your_score', `passed_inc_your_score:${sida}|${stdout}+${mid}#${pid}`)
        await writeClient.publish('passed_inc_opponent_score', `passed_inc_opponent_score:${sidb}`)
    }
    else {
        await writeClient.publish('failed', `failed:${sida}|${stdout}+${stderr}`)
    }
    
    await Submissions.create({
        source_code,
        language_id: language.id,
        language_name: language.name,
        stdin,
        stdout,
        status: status.id,
        mid: mid,
        by: pid,
        expected_output, 
        question_id: qid,
        runtime: time
    })

    res.send('Submission updated');
})

app.listen(port, () => { console.log(`listening to ${port}`) })
