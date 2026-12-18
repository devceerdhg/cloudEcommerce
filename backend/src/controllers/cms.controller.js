import {
  createAdminPage,
  createAdminPost,
  deleteAdminPage,
  deleteAdminPost,
  getPublicCmsBootstrap,
  getPublicPageBySlug,
  getPublicPostBySlug,
  listAdminMenus,
  listAdminPages,
  listAdminPosts,
  listPublicPosts,
  saveAdminMenu,
  updateAdminPage,
  updateAdminPost,
} from '../services/cms.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Public
export const getPublicBootstrapHandler = asyncHandler(async (_req, res) => {
  const data = await getPublicCmsBootstrap();
  return res.status(200).json(new ApiResponse(200, data, 'CMS bootstrap fetched'));
});

export const getPublicPageHandler = asyncHandler(async (req, res) => {
  const page = await getPublicPageBySlug(req.params.slug);
  return res.status(200).json(new ApiResponse(200, { page }, 'Page fetched'));
});

export const listPublicPostsHandler = asyncHandler(async (req, res) => {
  const posts = await listPublicPosts(req.query);
  return res.status(200).json(new ApiResponse(200, { posts }, 'Posts fetched'));
});

export const getPublicPostHandler = asyncHandler(async (req, res) => {
  const post = await getPublicPostBySlug(req.params.slug);
  return res.status(200).json(new ApiResponse(200, { post }, 'Post fetched'));
});

// Admin Pages
export const listAdminPagesHandler = asyncHandler(async (req, res) => {
  const pages = await listAdminPages(req.query);
  return res.status(200).json(new ApiResponse(200, { pages }, 'Admin pages fetched'));
});

export const createAdminPageHandler = asyncHandler(async (req, res) => {
  const page = await createAdminPage(req.body, req.user);
  return res.status(201).json(new ApiResponse(201, { page }, 'Page created'));
});

export const updateAdminPageHandler = asyncHandler(async (req, res) => {
  const page = await updateAdminPage(req.params.id, req.body);
  return res.status(200).json(new ApiResponse(200, { page }, 'Page updated'));
});

export const deleteAdminPageHandler = asyncHandler(async (req, res) => {
  const result = await deleteAdminPage(req.params.id);
  return res.status(200).json(new ApiResponse(200, result, 'Page deleted'));
});

// Admin Posts
export const listAdminPostsHandler = asyncHandler(async (req, res) => {
  const posts = await listAdminPosts(req.query);
  return res.status(200).json(new ApiResponse(200, { posts }, 'Admin posts fetched'));
});

export const createAdminPostHandler = asyncHandler(async (req, res) => {
  const post = await createAdminPost(req.body, req.user);
  return res.status(201).json(new ApiResponse(201, { post }, 'Post created'));
});

export const updateAdminPostHandler = asyncHandler(async (req, res) => {
  const post = await updateAdminPost(req.params.id, req.body);
  return res.status(200).json(new ApiResponse(200, { post }, 'Post updated'));
});

export const deleteAdminPostHandler = asyncHandler(async (req, res) => {
  const result = await deleteAdminPost(req.params.id);
  return res.status(200).json(new ApiResponse(200, result, 'Post deleted'));
});

// Admin Menus
export const listAdminMenusHandler = asyncHandler(async (_req, res) => {
  const menus = await listAdminMenus();
  return res.status(200).json(new ApiResponse(200, { menus }, 'Admin menus fetched'));
});

export const saveAdminMenuHandler = asyncHandler(async (req, res) => {
  const menu = await saveAdminMenu(req.params.location, req.body);
  return res.status(200).json(new ApiResponse(200, { menu }, 'Menu saved'));
});
