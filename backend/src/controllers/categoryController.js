const slugify = require("slugify");
const prisma = require("../lib/prisma");

const getCategories = async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
    res.status(200).json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const { name, image, parent, parentId } = req.body;
    if (!name) return res.status(400).json({ success: false, message: "Name is required" });

    const slug = slugify(name, { lower: true, strict: true });
    const category = await prisma.category.create({
      data: { name, slug, image: image || "", parentId: parentId || parent || null },
    });
    res.status(201).json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const category = await prisma.category.findUnique({ where: { id: req.params.id } });
    if (!category) return res.status(404).json({ success: false, message: "Category not found" });
    await prisma.category.delete({ where: { id: req.params.id } });
    res.status(200).json({ success: true, message: "Category deleted" });
  } catch (err) {
    next(err);
  }
};

module.exports = { getCategories, createCategory, deleteCategory };
