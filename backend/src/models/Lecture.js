"use strict";

const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const Lecture = sequelize.define("Lecture", {
  id: {
    type:          DataTypes.INTEGER,
    primaryKey:    true,
    autoIncrement: true
  },
  name: {
    type:      DataTypes.STRING(120),
    allowNull: false,
    unique:    true
  },
  speaker: {
    type:         DataTypes.STRING(80),
    allowNull:    true
  },
  active: {
    type:         DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName:   "lectures",
  timestamps:  true,
  underscored: true
});

module.exports = Lecture;
