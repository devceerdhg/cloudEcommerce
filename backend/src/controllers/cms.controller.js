import {
  applyTemplateToPage,
  createAdminPage,
  createAdminPost,
  createAdminTemplate,
  deleteAdminFormSubmission,
  deleteAdminPage,
  deleteAdminPost,
  deleteAdminTemplate,
  getGlobalKit,
  getPublicActiveThemeParts,
  getPublicCmsBootstrap,
  getPublicHomepage,
  getPublicPageBySlug,
  getPublicPostBySlug,
  listAdminFormSubmissions,
  listAdminMenus,
  listAdminPages,
  listAdminPosts,
  listAdminTemplates,
  listPublicPosts,
  restorePageRevision,
  saveAdminMenu,
  saveGlobalKit,
  submitPublicForm,
  updateAdminFormSubmission,
  updateAdminPage,
  updateAdminPost,
  updateAdminTemplate,
} from '../services/cms.service.js';
import {
  editBuilderElementWithAi,
  generateBuilderPageWithAi,
} from '../services/aiBuilderCopilot.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Public
export const getPublicBootstrapHandler = asyncHandler(async (_req, res) => {
  const data = await getPublicCmsBootstrap();
  return res.status(200).json(new ApiResponse(200, data, 'CMS bootstrap fetched'));
});

export const getPublicHomepageHandler = asyncHandler(async (_req, res) => {
  const page = await getPublicHomepage();
  res.set('Cache-Control', 'no-store');
  return res.status(200).json(new ApiResponse(200, { page }, 'Homepage fetched'));
});

export const getPublicGlobalKitHandler = asyncHandler(async (_req, res) => {
  const globalKit = await getGlobalKit();
  return res.status(200).json(new ApiResponse(200, { globalKit }, 'Global kit fetched'));
});

export const getPublicActiveThemePartsHandler = asyncHandler(async (_req, res) => {
  const data = await getPublicActiveThemeParts();
  res.set('Cache-Control', 'no-store');
  return res.status(200).json(new ApiResponse(200, data, 'Active theme parts fetched'));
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

export const submitPublicFormHandler = asyncHandler(async (req, res) => {
  const submission = await submitPublicForm(req.body);
  return res.status(201).json(new ApiResponse(201, { submission }, 'Form submitted'));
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
  const page = await updateAdminPage(req.params.id, req.body, req.user);
  return res.status(200).json(new ApiResponse(200, { page }, 'Page updated'));
});

export const restorePageRevisionHandler = asyncHandler(async (req, res) => {
  const page = await restorePageRevision(req.params.id, req.params.revId, req.user);
  return res.status(200).json(new ApiResponse(200, { page }, 'Page revision restored'));
});

export const applyTemplateToPageHandler = asyncHandler(async (req, res) => {
  const page = await applyTemplateToPage(req.params.id, req.body, req.user);
  return res.status(200).json(new ApiResponse(200, { page }, 'Template applied'));
});

export const deleteAdminPageHandler = asyncHandler(async (req, res) => {
  const result = await deleteAdminPage(req.params.id);
  return res.status(200).json(new ApiResponse(200, result, 'Page deleted'));
});

// Admin Templates
export const listAdminTemplatesHandler = asyncHandler(async (req, res) => {
  const templates = await listAdminTemplates(req.query);
  return res.status(200).json(new ApiResponse(200, { templates }, 'Templates fetched'));
});

export const createAdminTemplateHandler = asyncHandler(async (req, res) => {
  const template = await createAdminTemplate(req.body, req.user);
  return res.status(201).json(new ApiResponse(201, { template }, 'Template created'));
});

export const updateAdminTemplateHandler = asyncHandler(async (req, res) => {
  const template = await updateAdminTemplate(req.params.id, req.body);
  return res.status(200).json(new ApiResponse(200, { template }, 'Template updated'));
});

export const deleteAdminTemplateHandler = asyncHandler(async (req, res) => {
  const result = await deleteAdminTemplate(req.params.id);
  return res.status(200).json(new ApiResponse(200, result, 'Template deleted'));
});

// Admin Global Kit
export const getAdminGlobalKitHandler = asyncHandler(async (_req, res) => {
  const globalKit = await getGlobalKit();
  return res.status(200).json(new ApiResponse(200, { globalKit }, 'Global kit fetched'));
});

export const saveAdminGlobalKitHandler = asyncHandler(async (req, res) => {
  const globalKit = await saveGlobalKit(req.body);
  return res.status(200).json(new ApiResponse(200, { globalKit }, 'Global kit saved'));
});

// Admin Form Submissions
export const listAdminFormSubmissionsHandler = asyncHandler(async (req, res) => {
  const submissions = await listAdminFormSubmissions(req.query);
  return res.status(200).json(new ApiResponse(200, { submissions }, 'Form submissions fetched'));
});

export const updateAdminFormSubmissionHandler = asyncHandler(async (req, res) => {
  const submission = await updateAdminFormSubmission(req.params.id, req.body);
  return res.status(200).json(new ApiResponse(200, { submission }, 'Form submission updated'));
});

export const deleteAdminFormSubmissionHandler = asyncHandler(async (req, res) => {
  const result = await deleteAdminFormSubmission(req.params.id);
  return res.status(200).json(new ApiResponse(200, result, 'Form submission deleted'));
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

// Admin AI Builder Copilot
export const generateBuilderPageAiHandler = asyncHandler(async (req, res) => {
  const data = await generateBuilderPageWithAi(req.body || {});
  return res.status(200).json(new ApiResponse(200, data, 'Page generated with AI'));
});

export const editBuilderElementAiHandler = asyncHandler(async (req, res) => {
  const data = await editBuilderElementWithAi(req.body || {});
  return res.status(200).json(new ApiResponse(200, data, 'Element updated with AI'));
});
