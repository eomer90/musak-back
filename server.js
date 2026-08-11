const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const upload = require("./middleware/upload");
const cloudinary = require("./config/cloudinary");
const uploadToCloudinary = require("./utils/uploadToCloudinary");

const server = express();

server.use(express.json());
server.use(cors());

const PORT = process.env.PORT || 3000;
const ALBUM_ROUTE = "/albums";
const Album = require("./models/Album");

const levantarServer = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    server.listen(PORT, () => {
      console.log(`Servidor conectado en el puerto ${PORT}`);
    });
    console.log("MongoDb conectado");
  } catch (error) {
    console.log(error, "Error al conectar MongoDb");
  }
};

levantarServer();

server.get(ALBUM_ROUTE, async (req, res) => {
  try {
    const coleccion = await Album.find();
    const mensaje = "Colección encontrada con éxito";
    res.status(200).json({ mensaje, coleccion });
  } catch (error) {
    const mensaje = "Error al encontrar colección";
    res.status(500).json({ mensaje, error: error.message });
  }
});

server.get(`${ALBUM_ROUTE}/:id`, async (req, res) => {
  try {
    const { id } = req.params;
    const album = await Album.findById(id);
    const mensaje = "Album encontrado con éxito";
    res.status(200).json({ mensaje, album });
  } catch (error) {
    const mensaje = "Error al encontrar album";
    res.status(500).json({ mensaje, error: error.message });
  }
});

server.post(
  ALBUM_ROUTE,
  upload.fields([
    { name: "frontImage", maxCount: 1 },
    { name: "backImage", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const data = req.body;
      const files = req.files;

      const frontImage = files?.frontImage?.[0];
      const backImage = files?.backImage?.[0];

      const frontResult = frontImage
        ? await uploadToCloudinary(frontImage.buffer)
        : null;

      const backResult = backImage
        ? await uploadToCloudinary(backImage.buffer)
        : null;

      const album = await Album.create({
        ...data,
        price: Number(data.price),
        availability: data.availability === "true",
        frontImage: frontResult?.secure_url || "",
        backImage: backResult?.secure_url || "",
      });

      const mensaje = "Album guardado correctamente";

      res.status(201).json({
        mensaje,
        album,
      });
    } catch (error) {
      console.log(error);

      res.status(500).json({
        mensaje: "Error al guardar album",
        error: error.message,
      });
    }
  },
);
