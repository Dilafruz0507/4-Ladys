from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

products = [
    {
        "id": 1,
        "name": "Klassik ryukzak",
        "price": 240000,
        "category": "Aksessuarlar",
        "stock": 12
    },
    {
        "id": 2,
        "name": "Simsiz quloqchin",
        "price": 310000,
        "category": "Elektronika",
        "stock": 8
    },
    {
        "id": 3,
        "name": "Termos krujka 500ml",
        "price": 95000,
        "category": "Uy-ro'zg'or",
        "stock": 20
    }
]


@app.get("/")
def home():
    return jsonify({
        "status": "ok",
        "message": "Online dokon backend ishlamoqda"
    })


@app.get("/api/products")
def get_products():
    category = request.args.get("category")
    if category:
        filtered = [p for p in products if p["category"].lower() == category.lower()]
        return jsonify({"count": len(filtered), "products": filtered})
    return jsonify({"count": len(products), "products": products})


@app.get("/api/products/<int:product_id>")
def get_product_detail(product_id):
    for product in products:
        if product["id"] == product_id:
            return jsonify(product)
    return jsonify({"error": "Mahsulot topilmadi"}), 404


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)