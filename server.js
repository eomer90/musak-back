const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();
const jwt = require("jsonwebtoken");
const authenticateToken = require("./middleware/auth");

const upload = require("./middleware/upload");
const cloudinary = require("./config/cloudinary");
const uploadToCloudinary = require("./utils/uploadToCloudinary");

const server = express();

server.use(express.json());
server.use(cors());

const PORT = process.env.PORT || 3000;
const ALBUM_ROUTE = "/albums";
const Album = require("./models/Album");

const startServer = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    server.listen(PORT, () => {
      console.log(`Server connected to port ${PORT}`);
    });
    console.log("MongoDb connected");
  } catch (error) {
    console.log(error, "Error connecting MongoDb");
  }
};

startServer();

server.get("/auth/verify", authenticateToken, (req, res) => {
  res.status(200).json({
    message: "Token valid",
    user: req.user,
  });
});

server.get(ALBUM_ROUTE, async (req, res) => {
  try {
    const collection = await Album.find();
    const message = "Success finding collection";
    res.status(200).json({ message, collection });
  } catch (error) {
    const message = "Error finding collection";
    res.status(500).json({ message, error: error.message });
  }
});

server.get(`${ALBUM_ROUTE}/:id`, async (req, res) => {
  try {
    const { id } = req.params;
    const album = await Album.findById(id);
    const message = "Album encontrado con éxito";
    res.status(200).json({ message, album });
  } catch (error) {
    const message = "Error al encontrar album";
    res.status(500).json({ message, error: error.message });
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

      const message = "Album guardado correctamente";

      res.status(201).json({
        message,
        album,
      });
    } catch (error) {
      console.log(error);

      res.status(500).json({
        message: "Error al guardar album",
        error: error.message,
      });
    }
  },
);

server.post("/auth/login", async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        message: "Password is required",
      });
    }

    if (password !== process.env.ADMIN_PASSWORD) {
      return res.status(401).json({
        message: "Incorrect password",
      });
    }

    const token = jwt.sign({ role: "admin" }, process.env.JWT_SECRET, {
      expiresIn: "2h",
    });

    res.status(200).json({
      message: "Login successful",
      token,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
});

server.patch(ALBUM_ROUTE, async (req, res) => {
  try {
    const { ids } = req.body;
    const collectionUpdated = await Album.updateMany(
      { _id: { $in: ids } },
      { $set: { availability: false } },
    );
    const message = "Success updating the albums";
    res.status(200).json({ message, collectionUpdated });
  } catch (error) {
    const message = "Error updating the albums";
    res.status(500).json({ message, error: error.message });
  }
});

server.patch(
  `${ALBUM_ROUTE}/:id`,
  upload.fields([
    { name: "frontImage", maxCount: 1 },
    { name: "backImage", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const { id } = req.params;
      const data = req.body;
      const files = req.files;

      const frontImage = files?.frontImage?.[0];
      const backImage = files?.backImage?.[0];

      if (frontImage) {
        const frontResult = await uploadToCloudinary(frontImage.buffer);
        data.frontImage = frontResult.secure_url;
      }

      if (backImage) {
        const backResult = await uploadToCloudinary(backImage.buffer);
        data.backImage = backResult.secure_url;
      }

      if (data.price !== undefined) {
        data.price = Number(data.price);
      }

      if (data.availability !== undefined) {
        data.availability = data.availability === "true";
      }

      const albumUpdated = await Album.findByIdAndUpdate(id, data, {
        new: true,
        runValidators: true,
      });

      if (!albumUpdated) {
        return res.status(404).json({
          message: "Album not found",
        });
      }

      res.status(200).json({
        message: "Success updating album",
        album: albumUpdated,
      });
    } catch (error) {
      console.log(error);

      res.status(500).json({
        message: "Error updating album",
        error: error.message,
      });
    }
  },
);

server.delete(`${ALBUM_ROUTE}/:id`, async (req, res) => {
  try {
    const { id } = req.params;
    const albumDeleted = await Album.findById(id);
    const message = "Success deleting album";
    res.status(200).json({ message, albumDeleted });
  } catch (error) {
    const message = "Error deleting albums";
    res.status(500).json({ message, error: error.message });
  }
});
