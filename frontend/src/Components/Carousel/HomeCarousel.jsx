import React, { use } from 'react';
import { Carousel } from 'react-responsive-carousel';
import { useNavigate } from 'react-router-dom';
import 'react-responsive-carousel/lib/styles/carousel.min.css';
import exclusxiveOffers from '../Assets/exclusive-offer-image.jpg';
import newArrivalsImage from '../Assets/new_arrivals_image.jpg';
import './HomeCarousel.css';

const CarouselView = () => {

    const navigate = useNavigate();

    const handlePromotionClick = () => {
        navigate('/promotions');
    }

    const handleNewArrivalsClick = () => {
        navigate('/new-arrivals');
    }

    return (
        <Carousel autoPlay={true} infiniteLoop={true} showStatus={false} interval={6000} className='carousel'>
            <div className="hero">
            <div className="hero-left">
                <h2>NEW ARRIVALS</h2>
                <div>
                    <p>Discover the latest trends. Shop now and elevate your style!</p>
                </div>
                <div className="new-arrival-btn" onClick={() => handleNewArrivalsClick()}>
                    <div>View new arrivals</div>
                </div>
            </div>
            <div className="hero-right">
                <img src={newArrivalsImage} alt="ShopBag Logo" />
            </div>
        </div>
        <div className="hero">
            <div className="hero-left">
                <h2>PROMOTIONS</h2>
                <div>
                    <p>Discover exclusive deals for you. Don’t wait until it’s too late! Shop our sale now!</p>
                </div>
                <div className="promotion-btn" onClick={() => handlePromotionClick()}>
                    <div>View promotions</div>
                </div>
            </div>
            <div className="hero-right">
                <img src={exclusxiveOffers} alt="ShopBag Logo" />
            </div>
        </div>
        </Carousel>
    );
};

export default CarouselView;
