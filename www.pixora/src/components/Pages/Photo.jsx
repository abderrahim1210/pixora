import React, { useEffect, useRef, useState } from "react";
import { Navbar } from "./Layouts/Navbar";
import { FiCopy, FiFacebook, FiHeart, FiInstagram, FiStar, FiTwitter } from "react-icons/fi";
import { FaCalendar, FaCheck, FaCheckCircle, FaClock, FaComment, FaCrown, FaEye, FaFlag, FaHeart, FaLayerGroup, FaLock, FaLockOpen, FaPlus, FaShare, FaSync, FaTags, FaUser, FaWhatsapp } from "react-icons/fa";
import { FaLocationDot, FaPencil, FaX } from "react-icons/fa6";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { initEdit, toggleEdit, updateField } from "../Store/photoSlice";
import { api } from '../utils/api';
import Comments from "./Comments";

import LightBox from 'yet-another-react-lightbox';
import Zoom from 'yet-another-react-lightbox/plugins/zoom';
import 'yet-another-react-lightbox/styles.css';

import { Truncate } from "./Truncate";
import { useAuth } from "../context/AuthProvider";
import Swal from "sweetalert2";
import AsyncSelect from "react-select/async";
import PageSkeleton from "./PageSkeleton";
import { useModal } from "../context/ModalProvider";
import { MdCategory, MdPhotoLibrary } from "react-icons/md";
import ModalTemplate from "./Templates/ModalTemplate";
import { Footer } from "./Layouts/Footer";
import GalleriesTemplate from "./Templates/GalleriesTemplate";
import EditButton from "./EditButton";
import PhotosTemplate from "./Templates/PhotosTemplate";
import Tooltip from "../Overlays/Tooltip";
import { Flag } from "lucide-react";
import Report from "./Report";
import { Helmet } from "react-helmet-async";
import { PhotosLikeOriginal } from "./PhotosLikeOriginal";
import { useQuery } from "@tanstack/react-query";
import { toast } from 'sonner';
import { showPixoraToast } from "../../assets/js/toast";
import { slugiFy } from "../Home/Home";
export const Photo = (props) => {
    const { id } = useParams();
    const [photo, setPhoto] = useState({});
    const [category, setCategory] = useState({});
    const [categories, setCategories] = useState([]);
    const [likes, setLikes] = useState("");
    const [open, setOpen] = useState(false);
    const [cities, setCities] = useState([]);
    const [selectedCity, setSelectedCity] = useState(null);
    const [loading, setLoading] = useState(true);
    const [comments, setComments] = useState([]);
    const { user } = useAuth();
    const [liked, setLiked] = useState(photo?.is_liked);
    const isUser = user?.id === photo?.user_id;
    const { fields, isEdit, dirty } = useSelector(state => state.photo);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const url = `/photo/${id}`;
    const photoUrl = window.location.href;
    const encodeUrl = encodeURIComponent(photoUrl);
    const { show, openModal, closeModal } = useModal();
    const [galleries, setGalleries] = useState([]);
    const commentRef = useRef(null);
    const [selected, setSelected] = useState([]);
    const [requestMessage, setRequestMessage] = useState('');
    const [request, setRequest] = useState("");
    const [photosEdits, setPhotosEdits] = useState([]);
    useEffect(() => {
        api.get(url, { params: { id }, withCredentials: true })
            .then((res) => {
                if (res.data.success) {
                    setPhoto(res.data.photo);
                    setCategory(res.data.category);
                    setLikes(res.data.likes);
                    setComments(res.data.comments);
                    setRequest(res.data.request);
                    setLoading(false);
                    setPhotosEdits(res.data.photos_edits);
                }
            }).catch(err => {
                console.log(err?.response?.data?.message);
                setLoading(false);
            });
    }, [id]);
    const handleLike = async (photoid) => {
        try {
            const oldLiked = liked;
            setLiked(!liked);
            const res = await api.post("/add_like", { photo_id: photoid }, { withCredentials: true, withXSRFToken: true });
            if (res.data.success) {
                setPhoto((prevPhoto) =>
                    ({ ...prevPhoto, is_liked: !prevPhoto.is_liked, totalLikes: res.data.totalLikes })
                );

            }

            if (liked) {
                setLikes(prev => prev - 1)
            }
            else { setLikes(prev => prev + 1); }
        } catch (err) {
            console.log(err.response?.data);
            setLiked(oldLiked);
        }
    }

    const handleFeaturedToggle = () => {
        try {
            const changeStatus = async () => {
                const res = await api.post(`/change_featured/${id}`, { withCredentials: true, withXSRFToken: true });
                if (!res.data.success) {
                    console.log(res.data.message);
                }
                setPhoto(prev => ({ ...prev, is_featured: !prev.is_featured }));
            }
            changeStatus();
        } catch (err) {
            console.log(err?.response?.data);
        }
    }

    useEffect(() => {
        try {
            api.get('/get_galleries', { withCredentials: true, withXSRFToken: true })
                .then((res) => {
                    if (res.data.success) {
                        setGalleries(res.data.galleries);
                    }
                })
        } catch (err) {
            console.log(err.response?.data);
        }
    }, [])

    useEffect(() => {
        if (photo?.galleries) {
            setSelected(photo.galleries.map(g => g.id));
        }
    }, [photo]);

    useEffect(() => {
        if (photo) {
            dispatch(initEdit({
                title: photo.title,
                description: photo.description,
                category_id: photo.category_id,
                location: photo.location,
                visibility: photo.visibility,
                tags: photo.tags,
                galleries: selected
            }));
        }
    }, [photo, category]);

    useEffect(() => {
        try {
            api.get('/get_categories')
                .then(res => {
                    if (res.data.success) {
                        setCategories(res.data.categories);
                    }
                })
        } catch (err) {
            console.log(err.response?.data)
        }
    }, []);

    const deletePhoto = () => {
        Swal.fire({
            title: 'Delete photo',
            text: 'Are you sure for delete this photo ?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Yes , delete it',
            confirmButtonColor: '#ed3d3d',
            cancelButtonText: 'Cancel'
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    const res = await api.delete(url, { withCredentials: true, withXSRFToken: true });
                    if (res.data.success) {
                        showPixoraToast(res.data.message);
                    } else {
                        showPixoraToast(`Error : ${res.data.message}`);
                    }
                } catch (err) {
                    console.log(err.response?.data);
                } finally {
                    return navigate(`/user/${user?.username}/dashboard`);
                }
            }
        })
    }

    const handleEdit = async (data) => {
        try {
            const res = await api.post(`/photo/${id}`, { photo_id: photo.id, title: fields?.title, description: fields?.description, location: fields?.location, category_id: fields?.category_id, visibility: fields?.visibility, tags: fields?.tags, galleries: selected }, { withCredentials: true, withXSRFToken: true });
            if (res.data.success) {
                dispatch(initEdit(data))
                showPixoraToast(res.data.message);
                window.location.reload();
            } else {
                console.log(res.data.message);
                showPixoraToast(`Error : ${res.data.message}`);
            }
        } catch (err) {
            console.error(err.response?.data);
        }
    }

    const copyLink = () => {
        navigator.clipboard.writeText(photoUrl).then(() => {
            showPixoraToast('Link copied !')
        })
            .catch((err) => {
                showPixoraToast('Failed to copy link');
                console.error(err);
            })
    }

    const handleAddComment = () => {
        commentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        commentRef.current?.focus();
    }

    const toggleGallery = (id) => {
        setSelected((prev) => prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]);
    }

    const categoryPhoto = categories?.find(c => c.id === fields.category_id)?.name;

    const fetchPhotos = async () => {
        try {
            const res = await api.get('/photos_like_original', {
                params: {
                    id: photo?.id,
                    title: photo?.title,
                    category: photo?.category_id,
                    tags: photo?.tags
                },
                withCredentials: true
            });
            if (res.data.success) return res.data.photos;
        } catch (err) {
            console.log(err?.response?.data);
        }
    }

    const { data: photos_like_original = [], isLoading, error } = useQuery({
        queryKey: ['photos_like_original', photo?.id],
        queryFn: fetchPhotos,
        enabled: !!photo.id
    });

    const [savingGalleries, setSavingGalleries] = useState(false);

    const saveGalleries = async () => {
        setSavingGalleries(true);
        try {
            const res = await api.post(
                `/photo/${photo.id}/galleries`,
                { gallery_ids: selected },
                { withCredentials: true, withXSRFToken: true }
            );

            if (res.data.success) {
                setPhoto((prev) => ({ ...prev, galleries: res.data.galleries }));
                showPixoraToast(res.data.message);
                if (isEdit.galleries) dispatch(toggleEdit("galleries"));
                closeModal();
            } else {
                showPixoraToast(`Error : ${res.data.message}`);
            }
        } catch (err) {
            console.error(err.response?.data);
            showPixoraToast("Failed to update galleries");
        } finally {
            setSavingGalleries(false);
        }
    };

    const cancelGalleries = () => {
        setSelected(photo?.galleries?.map((g) => g.id) ?? []);
        if (isEdit.galleries) dispatch(toggleEdit("galleries"));
        closeModal();
    };

    return (
        <div data-bs-page="photo">
            <Helmet>
                <title>Pixora | Photo Preview</title>
                <meta name="description" content={`${photo.title}, photo by ${photo.username} on Pixora.`} />
                <link rel="canonical" href={`https://pixora-brf.pages.dev/photo/${photo.id}/${slugiFy(photo?.title)}`} />
            </Helmet>
            <Navbar />
            {
                show === "share" && (
                    <ModalTemplate show={show} closeModal={closeModal}>
                        <div>
                            <h3 className="share-title">Share this photo with your friends !</h3>
                            <div className="share-grid">
                                <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeUrl}`} className="share-btn facebook" target="_blank" rel="noopener noreferrer">
                                    <FiFacebook className="icon" />
                                    <span>Facebook</span>
                                </a>
                                <a href={`https://www.instagram.com`} className="share-btn instagram" target="_blank" rel="noopener noreferrer">
                                    <FiInstagram className="icon" />
                                    <span>Instagram</span>
                                </a>
                                <a href={`https://www.twitter.com/intent/tweet?url=${encodeUrl}&text=Check+this+photo`} className="share-btn twitter" target="_blank" rel="noopener noreferrer">
                                    <FiTwitter className="icon" />
                                    <span>Twitter</span>
                                </a>
                                <a href={`https://api.whatsapp.com/send?text=${encodeUrl}`} className="share-btn whatsapp" target="_blank" rel="noopener noreferrer">
                                    <FaWhatsapp className="icon" />
                                    <span>Whatsapp</span>
                                </a>
                                <a className="share-btn copy" onClick={() => copyLink()}>
                                    <FiCopy className="icon" />
                                    <span>Copy</span>
                                </a>
                            </div>
                        </div>
                    </ModalTemplate>
                )
            }
            {
                show === "addToGallery" && (
                    <ModalTemplate show={show} closeModal={closeModal}>
                        <div className="handle">
                            <h2>Add to gallery</h2>

                            <div className="gallery-item new">
                                <div className="thumb new-thumb"><FaPlus /></div>
                                <Link to={`/user/${user.username}/dashboard`} onClick={closeModal}>
                                    New Gallery
                                </Link>
                            </div>
                            <hr />

                            <div className="gallery-list">
                                {galleries.length === 0 && (
                                    <p className="text-muted">No galleries yet.</p>
                                )}

                                {galleries.map((g) => {
                                    const isSelected = selected.includes(g.id);
                                    const cover = g.cover || g.photos?.[0]?.filename;

                                    return (
                                        <div
                                            key={g.id}
                                            role="checkbox"
                                            aria-checked={isSelected}
                                            tabIndex={0}
                                            onClick={() => toggleGallery(g.id)}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter" || e.key === " ") {
                                                    e.preventDefault();
                                                    toggleGallery(g.id);
                                                }
                                            }}
                                            className={`gallery-item ${isSelected ? "selected" : ""}`}
                                        >
                                            <div className="left">
                                                {cover ? (
                                                    <img src={cover} alt="" />
                                                ) : (
                                                    <div className="no-image">
                                                        {g.title?.charAt(0)?.toUpperCase() ?? "?"}
                                                    </div>
                                                )}
                                                <span>{g.title}</span>
                                            </div>

                                            <div className={`checkbox ${isSelected ? "checked" : ""}`}>
                                                {isSelected && <div className="inner"></div>}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="d-flex gap-2 mt-3">
                                <button type="button" className="btn w-50" onClick={cancelGalleries}>
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-primary w-50"
                                    onClick={saveGalleries}
                                    disabled={savingGalleries}
                                >
                                    {savingGalleries ? "Saving..." : "Save"}
                                </button>
                            </div>
                        </div>
                    </ModalTemplate>
                )
            }

            {show === 'report' && (
                <ModalTemplate show={show} closeModal={closeModal}>
                    <Report id={photo?.id} user={user} type={'photo'} />
                </ModalTemplate>
            )}

            {
                loading ? <PageSkeleton page='photo' /> :
                    <div className="container-fluid photo-page mt-3 mb-3">
                        <div className="photo-viewer">
                            <LightBox
                                open={open}
                                close={() => setOpen(false)}
                                slides={[{ src: photo.filename, title: photo.title }]}
                                plugins={[Zoom]}
                                carousel={{
                                    arrows: false
                                }}
                            />
                            <img
                                src={photo?.image_url}
                                loading="lazy"
                                decoding="async"
                                onContextMenu={(e) => e.preventDefault()}
                                className="img-fluid photo-preview-image"
                                alt={photo.title}
                                style={{ cursor: "pointer" }}
                                onClick={() => {
                                    setOpen(true);
                                }
                                }
                            />

                            <div>
                                {
                                    photosEdits?.length > 0 && (
                                        <div className="mt-3">
                                            <hr />
                                            <h2 className="section-title fw-semibold text-capitalize">Edited by Other Users</h2>
                                            <PhotosEdited photos={photosEdits} />
                                        </div>
                                    )
                                }
                            </div>
                            {
                                photo && (
                                    <div className="d-none d-md-block photos_like_original">
                                        <PhotosLikeOriginal photos={photos_like_original} isLoading={isLoading} error={error} />
                                    </div>
                                )
                            }
                        </div>
                        <div className="details-panel">
                            <div className="socialActions">
                                <div>
                                    <a className={`likeButton ${liked || photo?.is_liked ? 'active' : ''}`} style={{ cursor: "pointer" }} onClick={() => handleLike(photo.id)} data-photo-id={photo?.id}>
                                        {liked || photo.is_liked ? <FaHeart size={20} /> : <FiHeart size={20} />}
                                    </a>
                                </div>
                                <div>
                                    <a id="commentButton" onClick={handleAddComment} style={{ cursor: "pointer" }}>
                                        <FaComment size={20} />
                                    </a>
                                </div>
                                <div>
                                    <a style={{ cursor: "pointer" }} id="shareButton" onClick={() => openModal('share')}>
                                        <FaShare size={20} />
                                    </a>
                                </div>
                            </div>
                            <ul className="list-group mt-3">
                                <li>
                                    {isEdit.title ? (<div><textarea rows={1} name="title" value={fields.title} placeholder="Title ..." onChange={(e) => dispatch(updateField({ field: "title", value: e.target.value }))} className="form-control" /></div>) : <Truncate text={photo.title} maxChars={50}>
                                        {({ text, toggle, open, showMore }) => (
                                            <h4>{text}{showMore && (<span className="showmore" onClick={toggle}>{open ? "Less" : "Show more"}</span>)}</h4>
                                        )}
                                    </Truncate>}
                                    <div className="d-flex justify-content-end">
                                        {isUser && (<button className="btn p-0 pencil-item" onClick={() => dispatch(toggleEdit("title"))}>{!isEdit.title ? (<FaPencil />) : (<FaCheck />)}</button>)}
                                    </div>
                                </li>
                                <li>
                                    {isEdit?.description ? (<div><textarea name="description" placeholder="description ..." className="form-control" rows={1} value={fields.description} onChange={(e) => dispatch(updateField({ field: "description", value: e.target.value }))} /></div>) : <Truncate text={photo?.description ?? "..."} maxLines={3}>
                                        {({ text, open, toggle, showMore, className, style }) => (
                                            <div><p className={className} style={style}>{text}</p>{showMore && (<span className="showmore" onClick={toggle}>{open ? "Less" : "Show more"}</span>)}</div>
                                        )}
                                    </Truncate>}
                                    <div className="d-flex justify-content-end">
                                        {isUser && (<button className="btn pencil-item p-0" onClick={() => dispatch(toggleEdit("description"))}>{!isEdit.description ? (<FaPencil />) : (<FaCheck />)}</button>)}
                                    </div>
                                </li>
                                <li>
                                    <FaCalendar />
                                    <p>{photo.created_at_human}</p>
                                </li>
                                <li>
                                    <FaUser />
                                    <Link to={`/photographer/${photo?.user?.id}`} style={{ textDecoration: 'none' }}>
                                        <p>{photo.user?.username}</p>
                                    </Link>
                                </li>
                                <li>
                                    <MdCategory />
                                    {isEdit.category ? (<div><select className="form-control" value={fields.category_id} onChange={(e) => dispatch(updateField({ field: "category_id", value: Number(e.target.value) }))} name="category">
                                        {
                                            categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))
                                        }
                                    </select> </div>) : <p>{categories.find(c => c.id === fields.category_id)?.name || "Unknown"}</p>}
                                    <div className="d-flex justify-content-end">
                                        {isUser && (<button className="btn pencil-item p-0" onClick={() => dispatch(toggleEdit("category"))}>{isEdit.category ? (<FaCheck />) : (<FaPencil />)}</button>)}
                                    </div>
                                </li>
                                <li>
                                    <FaHeart />
                                    <p>{likes} Likes</p>
                                </li>
                                <li>
                                    <FaComment />
                                    <p>{comments?.length ?? 0} Comments</p>
                                </li>
                                <li>
                                    <FaTags />
                                    {
                                        isEdit.tags ? (<div><textarea name="tags" className="form-control" placeholder="Tags ..." rows={1} value={fields.tags} onChange={(e) => dispatch(updateField({ field: "tags", value: e.target.value }))} /></div>) : (<Truncate text={photo.tags} maxChars={30}>
                                            {({ text }) => (
                                                <p>{text}</p>
                                            )}
                                        </Truncate>)
                                    }
                                    <div className="d-flex justify-content-end">
                                        {isUser && (<button className="btn p-0 pencil-item" onClick={() => dispatch(toggleEdit("tags"))}>{!isEdit.tags ? (<FaPencil />) : (<FaCheck />)}</button>)}
                                    </div>
                                </li>
                                <li>
                                    <MdPhotoLibrary />
                                    {photo.galleries.length > 0 ? (<p>{photo.galleries.map((g) => g.title).join(', ')}</p>) : (<p>Not galleries yet</p>)}
                                    <div className="d-flex justify-content-end">
                                        {isUser && (<button className="btn p-0 pencil-item" onClick={() => { openModal('addToGallery'); dispatch(toggleEdit('galleries')) }}>{!isEdit.galleries ? (<FaPencil />) : (<FaCheck />)}</button>)}
                                    </div>
                                </li>
                                <li>
                                    <FaEye />
                                    {
                                        isEdit.visibility ? (<select className="form-select mb-2" value={fields.visibility} onChange={(e) => dispatch(updateField({ field: "visibility", value: e.target.value }))}><option value="private">Private</option><option value="public">Public</option></select>) : (<p>{photo.visibility ?? "..."}</p>)
                                    }
                                    {isUser && (<button className="btn p-0 pencil-item" onClick={() => dispatch(toggleEdit("visibility"))}>{!isEdit.visibility ? (<FaPencil />) : (<FaCheck />)}</button>)}
                                </li>
                                {
                                    !isUser && (
                                        <div
                                            className="report-trigger-item d-flex align-items-center gap-2 text-danger opacity-75-hover"
                                            onClick={() => openModal('report')}
                                            style={{ cursor: 'pointer', transition: '0.3s' }}
                                        >
                                            <Flag size={14} fill="currentColor" fillOpacity={0.1} />
                                            <span className="small fw-bold text-uppercase" style={{ letterSpacing: '0.5px' }}>
                                                Report this photo
                                            </span>
                                        </div>
                                    )
                                }
                                {
                                    user?.role === 'user' && (
                                        <li>
                                            {!!photo.is_featured && (
                                                <Tooltip text={'This photo was handpicked by our curators for its outstanding composition, creativity, and technical excellence.'}>
                                                    <div className="featured-pill mb-2">
                                                        <FaCrown className="crown-icon" />
                                                        <span>Featured Content</span>
                                                    </div>
                                                </Tooltip>
                                            )}
                                        </li>
                                    )
                                }

                                {
                                    user?.role === 'admin' && (
                                        <button
                                            className={`pixora-admin-btn ${photo.is_featured ? 'featured-active' : ''}`}
                                            onClick={handleFeaturedToggle}
                                        >
                                            <FiStar className="btn-icon" />
                                            <span>{photo.is_featured ? 'Featured Content' : 'Make Featured'}</span>
                                        </button>
                                    )
                                }

                                {user?.id === photo.user_id && (<div className="d-flex justify-content-end align-items-center flex-column mb-2">
                                    <button
                                        type="reset"
                                        className="btn tooltip-tab d-none"
                                        id="resetInfos"
                                        title="Reset all changes"
                                    >
                                        <FaSync />
                                    </button>
                                    <button
                                        type="submit"
                                        className={`btn w-100 mb-2 ${!dirty ? "disabled" : ""}`}
                                        id="saveChangeBtn"
                                        onClick={() => handleEdit(fields)}
                                        disabled={!dirty}
                                    >
                                        Save changes
                                    </button>
                                    <button type="button" className="btn w-100" onClick={deletePhoto} id="deletePhoto">Delete</button>
                                </div>)}
                                {
                                    user?.role === "admin" && (
                                        <>
                                            <button type="button" className="btn w-100" onClick={deletePhoto} id="deletePhoto">Delete</button>
                                        </>
                                    )
                                }
                            </ul>
                            <Comments data={comments} commentRef={commentRef} photoId={photo.id} user={user} />
                            {
                                photo && (
                                    <div className="d-block d-md-none mt-3 photos_like_original">
                                        <PhotosLikeOriginal photos={photos_like_original} isLoading={isLoading} error={error} />
                                    </div>
                                )
                            }
                        </div>

                    </div>
            }
            <Footer type={"dash"} />
        </div>
    );
}
