"use strict";

const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const Rating = sequelize.define("Rating", {
  id: {
    type:          DataTypes.INTEGER,
    primaryKey:    true,
    autoIncrement: true
  },
  participant: {
    type:      DataTypes.STRING(80),
    allowNull: false,
    validate:  { notEmpty: true, len: [1, 80] }
  },
  lecture: {
    type:      DataTypes.STRING(120),
    allowNull: false,
    validate:  { notEmpty: true }
  },
  score: {
    type:      DataTypes.SMALLINT,
    allowNull: false,
    validate:  { min: 1, max: 5 }
  },
  comment: {
    type:         DataTypes.TEXT,
    allowNull:    true,
    defaultValue: null
  }
}, {
  tableName:  "ratings",
  timestamps: true,
  underscored: true,
  indexes: [{ fields: ["lecture"] }]
});

module.exports = Rating;
