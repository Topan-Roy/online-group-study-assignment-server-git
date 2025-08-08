const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express();
const port = process.env.PORT || 3000;
const admin = require("firebase-admin");
const decoded = Buffer.from(process.env.FB_SERVICE_KEY, 'base64').toString('utf8')
const serviceAccount = JSON.parse(decoded);
// middlewar
app.use(cors());
app.use(express.json());



const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.a6tztk3.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).send({ message: 'Unauthorized access - no token' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = await admin.auth().verifyIdToken(token);
    console.log('decoded',decoded);
       req.decoded = decoded;
     next();
  } catch (error) {
    res.status(403).send({ message: 'Forbidden access - invalid token' });
  }
 
 
}

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();
    // Send a ping to confirm a successful connection
    const assignmentCollection = client.db("groupStudy").collection("assignment");
    const submissionsCollection = client.db("groupStudy").collection("submission");
    // Study API
    // ✅ Create Assignment
    app.post('/assignments', async (req, res) => {
      const assignment = req.body;
      const result = await assignmentCollection.insertOne(assignment);
      res.send(result);
    });
    // ✅ Get All Assignments
    app.get('/assignments', async (req, res) => {
      const result = await assignmentCollection.find().toArray();
      res.send(result);
    });

    // ✅ Get Single Assignment by ID
    app.get('/assignments/:id', async (req, res) => {
      const id = req.params.id;
      const result = await assignmentCollection.findOne({ _id: new ObjectId(id) });
      res.send(result);
    });
    // ✅ Update Assignment by ID
    app.put('/assignments/:id', async (req, res) => {
      const id = req.params.id;
      const updatedData = req.body;
      const result = await assignmentCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: updatedData }
      );
      res.send(result);
    });
    // ✅ Delete Assignment by ID
    app.delete('/assignments/:id', async (req, res) => {
      const { id } = req.params;
      const email = req.query.email;
      const assignment = await assignmentCollection.findOne({ _id: new ObjectId(id) });

      const result = await assignmentCollection.deleteOne({ _id: new ObjectId(id) });
      res.send(result);
    });

    // submission API
    app.post('/submissions', async (req, res) => {
      const submission = req.body;
      const result = await submissionsCollection.insertOne(submission);
      res.send(result);
    });

    app.get('/submissions', verifyToken, async (req, res) => {
      const email = req.query.email;
      if(email !==req.decoded.email){
        return res.status(403).send({ message: 'Forbidden access' });
      }
      const result = await submissionsCollection.find({ email }).toArray();
      res.send(result);
    });
    // ✅ Get all pending submissions 
    app.get('/submissions/pending', async (req, res) => {
      const result = await submissionsCollection
        .find({ status: 'pending' })
        .toArray();
      res.send(result);
    });
    // ✅ Mark a submission
    app.put('/submissions/:id/mark', async (req, res) => {
      const id = req.params.id;
      const { obtainedMarks, feedback } = req.body;

      const result = await submissionsCollection.updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            obtainedMarks,
            feedback,
            status: 'completed',
          },
        }
      );
      res.send(result);
    });

    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);



app.get('/', (req, res) => {
  res.send('Online Group-Study  assignment')
})

app.listen(port, () => {
  console.log(`Online Group-Study listening on port ${port}`)
})
