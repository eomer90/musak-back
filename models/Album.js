const mongoose = require("mongoose");

const AlbumSchema = new mongoose.Schema(
  {
    name: String,
    artist: String,
    price: Number,
    condition: String,
    format: String,
    label: String,
    country: String,
    genre: String,
    year: String,
    availability: Boolean,
    desc: String,
    frontImage: {
      type: String,
      default: "",
    },

    backImage: {
      type: String,
      default: "",
    },
  },
  { collection: "Albums", timestamps: true },
);

module.exports = mongoose.model("Album", AlbumSchema);
