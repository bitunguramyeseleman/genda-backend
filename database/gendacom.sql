-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 22, 2026 at 03:07 PM
-- Server version: 10.11.19-MariaDB
-- PHP Version: 8.3.37

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `gendacom`
--

-- --------------------------------------------------------

--
-- Table structure for table `admin_invitations`
--

CREATE TABLE `admin_invitations` (
  `id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `invited_by` char(36) NOT NULL,
  `invitee_name` varchar(150) DEFAULT NULL,
  `invitee_phone` varchar(25) NOT NULL,
  `invitee_email` varchar(190) DEFAULT NULL,
  `token_hash` varchar(255) NOT NULL,
  `status` enum('pending','accepted','expired','revoked') NOT NULL DEFAULT 'pending',
  `expires_at` datetime NOT NULL,
  `accepted_user_id` char(36) DEFAULT NULL,
  `accepted_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `agencies`
--

CREATE TABLE `agencies` (
  `id` char(36) NOT NULL,
  `name` varchar(180) NOT NULL,
  `registration_number` varchar(100) DEFAULT NULL,
  `phone` varchar(25) NOT NULL,
  `email` varchar(190) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `status` enum('pending','approved','rejected','suspended') NOT NULL DEFAULT 'pending',
  `created_by` char(36) DEFAULT NULL,
  `reviewed_by` char(36) DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `rejection_reason` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `agency_admins`
--

CREATE TABLE `agency_admins` (
  `id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `assigned_by` char(36) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `agency_documents`
--

CREATE TABLE `agency_documents` (
  `id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `document_type` varchar(100) NOT NULL,
  `document_name` varchar(180) NOT NULL,
  `file_url` varchar(500) NOT NULL,
  `verification_status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `uploaded_by` char(36) DEFAULT NULL,
  `reviewed_by` char(36) DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `review_note` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `agency_payment_methods`
--

CREATE TABLE `agency_payment_methods` (
  `id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `method_type` enum('mobile_money','bank_transfer','cash','other') NOT NULL,
  `provider_name` varchar(100) NOT NULL,
  `account_name` varchar(180) DEFAULT NULL,
  `account_number` varchar(100) DEFAULT NULL,
  `merchant_code` varchar(100) DEFAULT NULL,
  `instructions` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `agency_route_segment_prices`
--

CREATE TABLE `agency_route_segment_prices` (
  `id` char(36) NOT NULL,
  `route_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `from_route_stop_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `to_route_stop_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `price` decimal(12,2) NOT NULL,
  `currency` char(3) NOT NULL DEFAULT 'RWF',
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `actor_user_id` char(36) DEFAULT NULL,
  `action` varchar(120) NOT NULL,
  `entity_type` varchar(100) NOT NULL,
  `entity_id` char(36) DEFAULT NULL,
  `old_values` longtext DEFAULT NULL,
  `new_values` longtext DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `auth_tokens`
--

CREATE TABLE `auth_tokens` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `token_hash` varchar(255) NOT NULL,
  `token_type` enum('email_verification','phone_verification','password_reset','refresh_token') NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `bookings`
--

CREATE TABLE `bookings` (
  `id` char(36) NOT NULL,
  `booking_reference` varchar(40) NOT NULL,
  `user_id` char(36) NOT NULL,
  `trip_id` char(36) NOT NULL,
  `boarding_route_stop_id` char(36) NOT NULL,
  `alighting_route_stop_id` char(36) NOT NULL,
  `status` enum('pending','confirmed','cancelled','expired','completed') NOT NULL DEFAULT 'pending',
  `total_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `currency` char(3) NOT NULL DEFAULT 'RWF',
  `expires_at` datetime DEFAULT NULL,
  `confirmed_at` datetime DEFAULT NULL,
  `cancelled_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `booking_seats`
--

CREATE TABLE `booking_seats` (
  `id` char(36) NOT NULL,
  `booking_id` char(36) NOT NULL,
  `trip_seat_id` char(36) NOT NULL,
  `seat_price` decimal(12,2) NOT NULL,
  `status` enum('held','booked','cancelled','expired') NOT NULL DEFAULT 'held',
  `hold_expires_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `buses`
--

CREATE TABLE `buses` (
  `id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `plate_number` varchar(40) NOT NULL,
  `bus_name` varchar(150) NOT NULL,
  `bus_type` varchar(80) NOT NULL DEFAULT 'Standard',
  `status` enum('active','inactive','maintenance') NOT NULL DEFAULT 'active',
  `created_by` char(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `bus_seats`
--

CREATE TABLE `bus_seats` (
  `id` char(36) NOT NULL,
  `bus_id` char(36) NOT NULL,
  `seat_number` varchar(20) NOT NULL,
  `seat_type` enum('standard','vip','accessible') NOT NULL DEFAULT 'standard',
  `seat_row` int(10) UNSIGNED DEFAULT NULL,
  `seat_column` int(10) UNSIGNED DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `title` varchar(180) NOT NULL,
  `message` text NOT NULL,
  `notification_type` enum('booking','payment','trip','system','general') NOT NULL DEFAULT 'general',
  `channel` enum('in_app','sms','email') NOT NULL DEFAULT 'in_app',
  `status` enum('unread','read','sent','failed') NOT NULL DEFAULT 'unread',
  `read_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `id` char(36) NOT NULL,
  `booking_id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `agency_payment_method_id` char(36) DEFAULT NULL,
  `amount` decimal(12,2) NOT NULL,
  `currency` char(3) NOT NULL DEFAULT 'RWF',
  `provider_name` varchar(100) NOT NULL,
  `provider_reference` varchar(180) DEFAULT NULL,
  `status` enum('pending','processing','successful','failed','cancelled','refunded') NOT NULL DEFAULT 'pending',
  `transaction_details` longtext DEFAULT NULL,
  `paid_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `payment_webhook_events`
--

CREATE TABLE `payment_webhook_events` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `payment_id` char(36) DEFAULT NULL,
  `provider_name` varchar(100) NOT NULL,
  `event_id` varchar(190) NOT NULL,
  `event_type` varchar(120) NOT NULL,
  `payload` longtext NOT NULL,
  `processing_status` enum('received','processed','failed') NOT NULL DEFAULT 'received',
  `processed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `refunds`
--

CREATE TABLE `refunds` (
  `id` char(36) NOT NULL,
  `payment_id` char(36) NOT NULL,
  `booking_id` char(36) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `reason` text NOT NULL,
  `status` enum('requested','approved','rejected','processing','completed','failed') NOT NULL DEFAULT 'requested',
  `requested_by` char(36) DEFAULT NULL,
  `reviewed_by` char(36) DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `processed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`id`, `name`, `description`, `created_at`) VALUES
(1, 'super_admin', 'Controls and manages the entire GendaCom platform.', '2026-12-14 11:13:33'),
(2, 'agency_admin', 'Manages only the agency assigned to this administrator.', '2026-12-14 11:13:33'),
(3, 'passenger', 'Can search trips and book bus tickets.', '2026-12-14 11:13:33');

-- --------------------------------------------------------

--
-- Table structure for table `routes`
--

CREATE TABLE `routes` (
  `id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `name` varchar(180) NOT NULL,
  `origin_station_id` char(36) NOT NULL,
  `destination_station_id` char(36) NOT NULL,
  `estimated_duration_minutes` int(10) UNSIGNED DEFAULT NULL,
  `status` enum('active','inactive') NOT NULL DEFAULT 'active',
  `is_system_generated` tinyint(1) NOT NULL DEFAULT 0,
  `created_by` char(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `route_stops`
--

CREATE TABLE `route_stops` (
  `id` char(36) NOT NULL,
  `route_id` char(36) NOT NULL,
  `station_id` char(36) NOT NULL,
  `stop_order` int(10) UNSIGNED NOT NULL,
  `arrival_offset_minutes` int(10) UNSIGNED DEFAULT NULL,
  `departure_offset_minutes` int(10) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `stations`
--

CREATE TABLE `stations` (
  `id` char(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `city` varchar(100) NOT NULL,
  `district` varchar(100) DEFAULT NULL,
  `country` varchar(100) NOT NULL DEFAULT 'Rwanda',
  `address` varchar(255) DEFAULT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `tickets`
--

CREATE TABLE `tickets` (
  `id` char(36) NOT NULL,
  `booking_id` char(36) NOT NULL,
  `booking_seat_id` char(36) NOT NULL,
  `ticket_number` varchar(60) NOT NULL,
  `qr_code_data` text NOT NULL,
  `status` enum('valid','used','cancelled','expired') NOT NULL DEFAULT 'valid',
  `issued_at` datetime NOT NULL DEFAULT current_timestamp(),
  `used_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `trips`
--

CREATE TABLE `trips` (
  `id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `route_id` char(36) NOT NULL,
  `bus_id` char(36) NOT NULL,
  `departure_at` datetime NOT NULL,
  `arrival_at` datetime NOT NULL,
  `base_price` decimal(12,2) NOT NULL,
  `currency` char(3) NOT NULL DEFAULT 'RWF',
  `status` enum('scheduled','boarding','departed','completed','cancelled') NOT NULL DEFAULT 'scheduled',
  `created_by` char(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `trip_route_segments`
--

CREATE TABLE `trip_route_segments` (
  `id` char(36) NOT NULL,
  `trip_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `route_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `segment_order` smallint(5) UNSIGNED NOT NULL,
  `route_name_snapshot` varchar(180) NOT NULL,
  `price` decimal(12,2) NOT NULL,
  `currency` char(3) NOT NULL DEFAULT 'RWF',
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `trip_seats`
--

CREATE TABLE `trip_seats` (
  `id` char(36) NOT NULL,
  `trip_id` char(36) NOT NULL,
  `bus_seat_id` char(36) NOT NULL,
  `status` enum('available','blocked') NOT NULL DEFAULT 'available',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `trip_segment_prices`
--

CREATE TABLE `trip_segment_prices` (
  `id` char(36) NOT NULL,
  `trip_id` char(36) NOT NULL,
  `from_route_stop_id` char(36) NOT NULL,
  `to_route_stop_id` char(36) NOT NULL,
  `price` decimal(12,2) NOT NULL,
  `currency` char(3) NOT NULL DEFAULT 'RWF',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` char(36) NOT NULL,
  `full_name` varchar(150) NOT NULL,
  `phone` varchar(25) NOT NULL,
  `email` varchar(190) DEFAULT NULL,
  `password_hash` varchar(255) NOT NULL,
  `status` enum('active','pending','suspended') NOT NULL DEFAULT 'active',
  `phone_verified_at` datetime DEFAULT NULL,
  `email_verified_at` datetime DEFAULT NULL,
  `last_login_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `full_name`, `phone`, `email`, `password_hash`, `status`, `phone_verified_at`, `email_verified_at`, `last_login_at`, `created_at`, `updated_at`) VALUES
('05257731-5731-40c2-b301-baccba107bcd', 'Test Agency Manager', '0780000000', 'manager@example.com', 'scrypt$32768$8$1$QI8DImmo8NOvyP4uT8j_kw$qk_Xd25YkWJ4G3dzSKI8zAr-K1l-jvoy1lWwevQqrS4TWqIlGozjOf0-TqHfBiWkCj3VgA-G2MexmbiBg_-pdw', 'active', NULL, NULL, '2026-12-22 15:46:12', '2026-12-14 12:57:32', '2026-12-22 13:46:12'),
('2b5674f6-1edf-443e-b6d6-5f295661b339', 'BTSE Seleman', '0795601609', 'btseleman@gmail.com', 'scrypt$32768$8$1$KZXmiUWK6hVHhvzioKukgw$PZSmKbKiauz-YVwU8t3K22vh69JStAg3PlCFMzjGXUJgqF5H6ng82pRFL0oBut7Z2lV1PV37U03BE7i2C_xUEA', 'active', NULL, NULL, '2026-12-22 15:47:23', '2026-12-14 11:32:30', '2026-12-22 13:47:23'),
('a678aa37-5139-4966-8845-a2a9d904ebe0', 'MAMA', '0781547473', NULL, 'scrypt$32768$8$1$dPdJbaABIDKhfzznwpCSmg$nQXBmgCg8YaYoiwrlYsqtYX9l3LThgguL03Iee1McDjceS22DBhotDp61XfPPROqIgRRaPVky5Oo6ARFQhjghg', 'active', NULL, NULL, '2026-12-18 14:16:03', '2026-12-18 10:36:37', '2026-12-18 12:16:03');

-- --------------------------------------------------------

--
-- Table structure for table `user_locations`
--

CREATE TABLE `user_locations` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `country` varchar(100) NOT NULL DEFAULT 'Rwanda',
  `province` varchar(100) DEFAULT NULL,
  `district` varchar(100) DEFAULT NULL,
  `sector` varchar(100) DEFAULT NULL,
  `cell` varchar(100) DEFAULT NULL,
  `village` varchar(100) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL,
  `location_source` enum('manual','gps') NOT NULL DEFAULT 'manual',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `user_roles`
--

CREATE TABLE `user_roles` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `user_id` char(36) NOT NULL,
  `role_id` int(10) UNSIGNED NOT NULL,
  `assigned_by` char(36) DEFAULT NULL,
  `assigned_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `user_roles`
--

INSERT INTO `user_roles` (`id`, `user_id`, `role_id`, `assigned_by`, `assigned_at`) VALUES
(1, '2b5674f6-1edf-443e-b6d6-5f295661b339', 1, NULL, '2026-12-14 11:32:30'),
(4, '05257731-5731-40c2-b301-baccba107bcd', 3, NULL, '2026-12-22 13:45:08'),
(5, 'a678aa37-5139-4966-8845-a2a9d904ebe0', 3, NULL, '2026-12-22 13:45:08');

-- --------------------------------------------------------

--
-- Table structure for table `user_sessions`
--

CREATE TABLE `user_sessions` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `refresh_token_hash` varchar(255) NOT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `expires_at` datetime NOT NULL,
  `revoked_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `user_sessions`
--

INSERT INTO `user_sessions` (`id`, `user_id`, `refresh_token_hash`, `ip_address`, `user_agent`, `expires_at`, `revoked_at`, `created_at`) VALUES
('36053307-b261-48e2-83e7-cd6deb060e31', '2b5674f6-1edf-443e-b6d6-5f295661b339', '9b4ea7e02f2e9d4aad7e611248d7b0f61bf1faff3b6f2c2006cac92b5e5f0f27', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-29 15:47:23', NULL, '2026-12-22 13:47:23'),
('7090395b-8324-458c-a949-e5a143f59ab1', '05257731-5731-40c2-b301-baccba107bcd', 'f1d2a2a0c9c59caedb6cbeca8d5fa62f4206dc3d787b7ea07f5b56313db48d8f', '::1', 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Edg/159.0.0.0 Mobile Safari/537.36', '2026-12-29 15:46:12', NULL, '2026-12-22 13:46:12');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admin_invitations`
--
ALTER TABLE `admin_invitations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_admin_invitations_token_hash` (`token_hash`),
  ADD KEY `idx_admin_invitations_agency` (`agency_id`),
  ADD KEY `idx_admin_invitations_status_expiry` (`status`,`expires_at`),
  ADD KEY `fk_admin_invitations_invited_by` (`invited_by`),
  ADD KEY `fk_admin_invitations_accepted_user` (`accepted_user_id`);

--
-- Indexes for table `agencies`
--
ALTER TABLE `agencies`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_agencies_registration_number` (`registration_number`),
  ADD KEY `idx_agencies_status` (`status`),
  ADD KEY `fk_agencies_created_by` (`created_by`),
  ADD KEY `fk_agencies_reviewed_by` (`reviewed_by`);

--
-- Indexes for table `agency_admins`
--
ALTER TABLE `agency_admins`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_agency_admins_user` (`user_id`),
  ADD KEY `idx_agency_admins_agency_active` (`agency_id`,`is_active`),
  ADD KEY `fk_agency_admins_assigned_by` (`assigned_by`);

--
-- Indexes for table `agency_documents`
--
ALTER TABLE `agency_documents`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_agency_documents_agency` (`agency_id`),
  ADD KEY `idx_agency_documents_status` (`verification_status`),
  ADD KEY `fk_agency_documents_uploaded_by` (`uploaded_by`),
  ADD KEY `fk_agency_documents_reviewed_by` (`reviewed_by`);

--
-- Indexes for table `agency_payment_methods`
--
ALTER TABLE `agency_payment_methods`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_agency_payment_methods_agency_active` (`agency_id`,`is_active`);

--
-- Indexes for table `agency_route_segment_prices`
--
ALTER TABLE `agency_route_segment_prices`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_agency_route_segment_fare` (`route_id`,`from_route_stop_id`,`to_route_stop_id`),
  ADD KEY `idx_agency_route_segment_prices_route` (`route_id`),
  ADD KEY `idx_agency_route_segment_prices_from` (`from_route_stop_id`),
  ADD KEY `idx_agency_route_segment_prices_to` (`to_route_stop_id`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_audit_logs_actor` (`actor_user_id`),
  ADD KEY `idx_audit_logs_entity` (`entity_type`,`entity_id`),
  ADD KEY `idx_audit_logs_created` (`created_at`);

--
-- Indexes for table `auth_tokens`
--
ALTER TABLE `auth_tokens`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_auth_tokens_hash` (`token_hash`),
  ADD KEY `idx_auth_tokens_user_type` (`user_id`,`token_type`),
  ADD KEY `idx_auth_tokens_expiry` (`expires_at`);

--
-- Indexes for table `bookings`
--
ALTER TABLE `bookings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_bookings_reference` (`booking_reference`),
  ADD KEY `idx_bookings_user_created` (`user_id`,`created_at`),
  ADD KEY `idx_bookings_trip_status` (`trip_id`,`status`),
  ADD KEY `idx_bookings_boarding_stop` (`boarding_route_stop_id`),
  ADD KEY `idx_bookings_alighting_stop` (`alighting_route_stop_id`);

--
-- Indexes for table `booking_seats`
--
ALTER TABLE `booking_seats`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_booking_seats_booking_trip_seat` (`booking_id`,`trip_seat_id`),
  ADD KEY `idx_booking_seats_seat_status_expiry` (`trip_seat_id`,`status`,`hold_expires_at`),
  ADD KEY `idx_booking_seats_booking` (`booking_id`);

--
-- Indexes for table `buses`
--
ALTER TABLE `buses`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_buses_plate_number` (`plate_number`),
  ADD KEY `idx_buses_agency_status` (`agency_id`,`status`),
  ADD KEY `fk_buses_created_by` (`created_by`);

--
-- Indexes for table `bus_seats`
--
ALTER TABLE `bus_seats`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_bus_seats_bus_number` (`bus_id`,`seat_number`),
  ADD KEY `idx_bus_seats_bus_active` (`bus_id`,`is_active`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_notifications_user_status` (`user_id`,`status`),
  ADD KEY `idx_notifications_created` (`created_at`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_payments_provider_reference` (`provider_reference`),
  ADD KEY `idx_payments_booking` (`booking_id`),
  ADD KEY `idx_payments_agency_status` (`agency_id`,`status`),
  ADD KEY `fk_payments_method` (`agency_payment_method_id`);

--
-- Indexes for table `payment_webhook_events`
--
ALTER TABLE `payment_webhook_events`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_payment_webhook_provider_event` (`provider_name`,`event_id`),
  ADD KEY `idx_payment_webhook_payment` (`payment_id`);

--
-- Indexes for table `refunds`
--
ALTER TABLE `refunds`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_refunds_payment` (`payment_id`),
  ADD KEY `idx_refunds_booking` (`booking_id`),
  ADD KEY `idx_refunds_status` (`status`),
  ADD KEY `fk_refunds_requested_by` (`requested_by`),
  ADD KEY `fk_refunds_reviewed_by` (`reviewed_by`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_roles_name` (`name`);

--
-- Indexes for table `routes`
--
ALTER TABLE `routes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_routes_agency_status` (`agency_id`,`status`),
  ADD KEY `idx_routes_origin_destination` (`origin_station_id`,`destination_station_id`),
  ADD KEY `fk_routes_destination_station` (`destination_station_id`),
  ADD KEY `fk_routes_created_by` (`created_by`),
  ADD KEY `idx_routes_agency_generated_status` (`agency_id`,`is_system_generated`,`status`);

--
-- Indexes for table `route_stops`
--
ALTER TABLE `route_stops`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_route_stops_order` (`route_id`,`stop_order`),
  ADD UNIQUE KEY `uq_route_stops_station` (`route_id`,`station_id`),
  ADD KEY `idx_route_stops_station` (`station_id`);

--
-- Indexes for table `stations`
--
ALTER TABLE `stations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_stations_name` (`name`),
  ADD KEY `idx_stations_city` (`city`),
  ADD KEY `idx_stations_active` (`is_active`);

--
-- Indexes for table `tickets`
--
ALTER TABLE `tickets`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_tickets_ticket_number` (`ticket_number`),
  ADD UNIQUE KEY `uq_tickets_booking_seat` (`booking_seat_id`),
  ADD KEY `idx_tickets_booking` (`booking_id`),
  ADD KEY `idx_tickets_status` (`status`);

--
-- Indexes for table `trips`
--
ALTER TABLE `trips`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_trips_search` (`departure_at`,`status`),
  ADD KEY `idx_trips_agency` (`agency_id`,`departure_at`),
  ADD KEY `idx_trips_route` (`route_id`),
  ADD KEY `idx_trips_bus` (`bus_id`),
  ADD KEY `fk_trips_created_by` (`created_by`);

--
-- Indexes for table `trip_route_segments`
--
ALTER TABLE `trip_route_segments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_trip_route_segments_order` (`trip_id`,`segment_order`),
  ADD KEY `idx_trip_route_segments_trip` (`trip_id`),
  ADD KEY `idx_trip_route_segments_route` (`route_id`);

--
-- Indexes for table `trip_seats`
--
ALTER TABLE `trip_seats`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_trip_seats_trip_bus_seat` (`trip_id`,`bus_seat_id`),
  ADD KEY `idx_trip_seats_trip_status` (`trip_id`,`status`),
  ADD KEY `fk_trip_seats_bus_seat` (`bus_seat_id`);

--
-- Indexes for table `trip_segment_prices`
--
ALTER TABLE `trip_segment_prices`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_trip_segment_price` (`trip_id`,`from_route_stop_id`,`to_route_stop_id`),
  ADD KEY `idx_segment_price_trip` (`trip_id`),
  ADD KEY `fk_segment_price_from_stop` (`from_route_stop_id`),
  ADD KEY `fk_segment_price_to_stop` (`to_route_stop_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_users_phone` (`phone`),
  ADD UNIQUE KEY `uq_users_email` (`email`),
  ADD KEY `idx_users_status` (`status`);

--
-- Indexes for table `user_locations`
--
ALTER TABLE `user_locations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_user_locations_user` (`user_id`),
  ADD KEY `idx_user_locations_district` (`country`,`province`,`district`);

--
-- Indexes for table `user_roles`
--
ALTER TABLE `user_roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_user_roles_user_role` (`user_id`,`role_id`),
  ADD KEY `idx_user_roles_role` (`role_id`),
  ADD KEY `fk_user_roles_assigned_by` (`assigned_by`);

--
-- Indexes for table `user_sessions`
--
ALTER TABLE `user_sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_user_sessions_refresh_hash` (`refresh_token_hash`),
  ADD KEY `idx_user_sessions_user_expiry` (`user_id`,`expires_at`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `payment_webhook_events`
--
ALTER TABLE `payment_webhook_events`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `roles`
--
ALTER TABLE `roles`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `user_roles`
--
ALTER TABLE `user_roles`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `admin_invitations`
--
ALTER TABLE `admin_invitations`
  ADD CONSTRAINT `fk_admin_invitations_accepted_user` FOREIGN KEY (`accepted_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_admin_invitations_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`),
  ADD CONSTRAINT `fk_admin_invitations_invited_by` FOREIGN KEY (`invited_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `agencies`
--
ALTER TABLE `agencies`
  ADD CONSTRAINT `fk_agencies_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_agencies_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `agency_admins`
--
ALTER TABLE `agency_admins`
  ADD CONSTRAINT `fk_agency_admins_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`),
  ADD CONSTRAINT `fk_agency_admins_assigned_by` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_agency_admins_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `agency_documents`
--
ALTER TABLE `agency_documents`
  ADD CONSTRAINT `fk_agency_documents_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`),
  ADD CONSTRAINT `fk_agency_documents_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_agency_documents_uploaded_by` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `agency_payment_methods`
--
ALTER TABLE `agency_payment_methods`
  ADD CONSTRAINT `fk_agency_payment_methods_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`);

--
-- Constraints for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `fk_audit_logs_actor` FOREIGN KEY (`actor_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `auth_tokens`
--
ALTER TABLE `auth_tokens`
  ADD CONSTRAINT `fk_auth_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `bookings`
--
ALTER TABLE `bookings`
  ADD CONSTRAINT `fk_bookings_alighting_stop` FOREIGN KEY (`alighting_route_stop_id`) REFERENCES `route_stops` (`id`),
  ADD CONSTRAINT `fk_bookings_boarding_stop` FOREIGN KEY (`boarding_route_stop_id`) REFERENCES `route_stops` (`id`),
  ADD CONSTRAINT `fk_bookings_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips` (`id`),
  ADD CONSTRAINT `fk_bookings_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `booking_seats`
--
ALTER TABLE `booking_seats`
  ADD CONSTRAINT `fk_booking_seats_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_booking_seats_trip_seat` FOREIGN KEY (`trip_seat_id`) REFERENCES `trip_seats` (`id`);

--
-- Constraints for table `buses`
--
ALTER TABLE `buses`
  ADD CONSTRAINT `fk_buses_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`),
  ADD CONSTRAINT `fk_buses_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `bus_seats`
--
ALTER TABLE `bus_seats`
  ADD CONSTRAINT `fk_bus_seats_bus` FOREIGN KEY (`bus_id`) REFERENCES `buses` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `fk_payments_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`),
  ADD CONSTRAINT `fk_payments_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`),
  ADD CONSTRAINT `fk_payments_method` FOREIGN KEY (`agency_payment_method_id`) REFERENCES `agency_payment_methods` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `payment_webhook_events`
--
ALTER TABLE `payment_webhook_events`
  ADD CONSTRAINT `fk_payment_webhook_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `refunds`
--
ALTER TABLE `refunds`
  ADD CONSTRAINT `fk_refunds_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`),
  ADD CONSTRAINT `fk_refunds_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`),
  ADD CONSTRAINT `fk_refunds_requested_by` FOREIGN KEY (`requested_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_refunds_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `routes`
--
ALTER TABLE `routes`
  ADD CONSTRAINT `fk_routes_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`),
  ADD CONSTRAINT `fk_routes_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_routes_destination_station` FOREIGN KEY (`destination_station_id`) REFERENCES `stations` (`id`),
  ADD CONSTRAINT `fk_routes_origin_station` FOREIGN KEY (`origin_station_id`) REFERENCES `stations` (`id`);

--
-- Constraints for table `route_stops`
--
ALTER TABLE `route_stops`
  ADD CONSTRAINT `fk_route_stops_route` FOREIGN KEY (`route_id`) REFERENCES `routes` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_route_stops_station` FOREIGN KEY (`station_id`) REFERENCES `stations` (`id`);

--
-- Constraints for table `tickets`
--
ALTER TABLE `tickets`
  ADD CONSTRAINT `fk_tickets_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`),
  ADD CONSTRAINT `fk_tickets_booking_seat` FOREIGN KEY (`booking_seat_id`) REFERENCES `booking_seats` (`id`);

--
-- Constraints for table `trips`
--
ALTER TABLE `trips`
  ADD CONSTRAINT `fk_trips_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`),
  ADD CONSTRAINT `fk_trips_bus` FOREIGN KEY (`bus_id`) REFERENCES `buses` (`id`),
  ADD CONSTRAINT `fk_trips_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_trips_route` FOREIGN KEY (`route_id`) REFERENCES `routes` (`id`);

--
-- Constraints for table `trip_seats`
--
ALTER TABLE `trip_seats`
  ADD CONSTRAINT `fk_trip_seats_bus_seat` FOREIGN KEY (`bus_seat_id`) REFERENCES `bus_seats` (`id`),
  ADD CONSTRAINT `fk_trip_seats_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `trip_segment_prices`
--
ALTER TABLE `trip_segment_prices`
  ADD CONSTRAINT `fk_segment_price_from_stop` FOREIGN KEY (`from_route_stop_id`) REFERENCES `route_stops` (`id`),
  ADD CONSTRAINT `fk_segment_price_to_stop` FOREIGN KEY (`to_route_stop_id`) REFERENCES `route_stops` (`id`),
  ADD CONSTRAINT `fk_segment_price_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips` (`id`);

--
-- Constraints for table `user_locations`
--
ALTER TABLE `user_locations`
  ADD CONSTRAINT `fk_user_locations_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `user_roles`
--
ALTER TABLE `user_roles`
  ADD CONSTRAINT `fk_user_roles_assigned_by` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_user_roles_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`),
  ADD CONSTRAINT `fk_user_roles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `user_sessions`
--
ALTER TABLE `user_sessions`
  ADD CONSTRAINT `fk_user_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
