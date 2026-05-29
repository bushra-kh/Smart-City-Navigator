from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()


class Vehicle(db.Model):
    __tablename__ = "vehicles"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    vehicle_type = db.Column(db.String(50), nullable=False)
    node_id = db.Column(db.String(50), nullable=False)
    lat = db.Column(db.Float, nullable=False)
    lon = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default="available")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "type": self.vehicle_type,
            "node_id": self.node_id,
            "lat": self.lat,
            "lon": self.lon,
            "status": self.status,
        }


class Incident(db.Model):
    __tablename__ = "incidents"
    id = db.Column(db.Integer, primary_key=True)
    node_id = db.Column(db.String(50), nullable=False)
    lat = db.Column(db.Float, nullable=False)
    lon = db.Column(db.Float, nullable=False)
    priority = db.Column(db.Integer, default=1)
    description = db.Column(db.String(200), default="Incident")
    resolved = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "node_id": self.node_id,
            "lat": self.lat,
            "lon": self.lon,
            "priority": self.priority,
            "description": self.description,
            "resolved": self.resolved,
        }


class SignalSchedule(db.Model):
    __tablename__ = "signal_schedules"
    id = db.Column(db.Integer, primary_key=True)
    vehicle_id = db.Column(db.String(50))
    intersection_id = db.Column(db.String(50))
    state = db.Column(db.String(10))
    arrival_time = db.Column(db.Float)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "vehicle_id": self.vehicle_id,
            "intersection_id": self.intersection_id,
            "state": self.state,
            "arrival_time": self.arrival_time,
        }
