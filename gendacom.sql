-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 14, 2026 at 03:02 PM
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

--
-- Dumping data for table `admin_invitations`
--

INSERT INTO `admin_invitations` (`id`, `agency_id`, `invited_by`, `invitee_name`, `invitee_phone`, `invitee_email`, `token_hash`, `status`, `expires_at`, `accepted_user_id`, `accepted_at`, `created_at`) VALUES
('621c690a-e2ac-4e86-8908-6198b1f9238f', 'aa2f734b-f7b9-11f1-baf7-d0ad085b7673', '2b5674f6-1edf-443e-b6d6-5f295661b339', 'Test Agency Manager', '0780000000', 'manager@example.com', '993946c761159a47bf49f84708bc3ae326461df888b1b655fa1f54373d5fc1b9', 'accepted', '2026-12-15 14:54:44', '05257731-5731-40c2-b301-baccba107bcd', '2026-12-14 14:57:32', '2026-12-14 12:54:44');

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

--
-- Dumping data for table `agencies`
--

INSERT INTO `agencies` (`id`, `name`, `registration_number`, `phone`, `email`, `address`, `status`, `created_by`, `reviewed_by`, `reviewed_at`, `rejection_reason`, `created_at`, `updated_at`) VALUES
('aa2f734b-f7b9-11f1-baf7-d0ad085b7673', 'GendaCom Test Agency', 'GC-TEST-001', '0000000000', NULL, 'Kigali, Rwanda', 'approved', '2b5674f6-1edf-443e-b6d6-5f295661b339', '2b5674f6-1edf-443e-b6d6-5f295661b339', '2026-12-14 14:41:16', NULL, '2026-12-14 12:27:02', '2026-12-14 12:41:16');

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

--
-- Dumping data for table `agency_admins`
--

INSERT INTO `agency_admins` (`id`, `agency_id`, `user_id`, `assigned_by`, `is_active`, `created_at`, `updated_at`) VALUES
('8c03e8bd-7ed2-4afe-a7ba-455de13ec319', 'aa2f734b-f7b9-11f1-baf7-d0ad085b7673', '05257731-5731-40c2-b301-baccba107bcd', '2b5674f6-1edf-443e-b6d6-5f295661b339', 1, '2026-12-14 12:57:32', '2026-12-14 12:57:32');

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

--
-- Dumping data for table `buses`
--

INSERT INTO `buses` (`id`, `agency_id`, `plate_number`, `bus_name`, `bus_type`, `status`, `created_by`, `created_at`, `updated_at`) VALUES
('e896ef68-4980-4b7d-82de-1cd0937de281', 'aa2f734b-f7b9-11f1-baf7-d0ad085b7673', 'RAB 204 C', 'RITCO', 'Standard', 'active', '05257731-5731-40c2-b301-baccba107bcd', '2026-12-14 13:46:33', '2026-12-14 13:46:33');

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

--
-- Dumping data for table `bus_seats`
--

INSERT INTO `bus_seats` (`id`, `bus_id`, `seat_number`, `seat_type`, `seat_row`, `seat_column`, `is_active`, `created_at`) VALUES
('0221d40e-db5d-4cee-87f9-1da8029eab45', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'F1', 'standard', 6, 1, 1, '2026-12-14 13:59:28'),
('04b1df2c-bff6-42dc-ae9c-f3e78bb4c80e', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'F6', 'standard', 6, 6, 1, '2026-12-14 13:59:28'),
('1068cc4e-5a14-4fdb-bb31-88a408448912', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'G2', 'standard', 7, 2, 1, '2026-12-14 13:59:28'),
('1d43ae54-472b-44fe-b28b-b2cc05d168b8', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'J1', 'standard', 10, 1, 1, '2026-12-14 13:59:28'),
('24626d31-38e5-44a6-ba1f-9c47cbc47e91', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'H4', 'standard', 8, 4, 1, '2026-12-14 13:59:28'),
('256e3393-d4e2-4366-80cb-dc0a451b6026', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'D4', 'standard', 4, 4, 1, '2026-12-14 13:56:23'),
('3294b14c-7c7f-46f7-b21f-cb39d991e461', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'B1', 'standard', 2, 1, 1, '2026-12-14 13:56:23'),
('3b0d71f3-93c6-4979-9f99-9c046c069cf3', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'I1', 'standard', 9, 1, 1, '2026-12-14 13:59:28'),
('40f2d44e-cd06-4bad-bd77-2dfaba819619', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'I5', 'standard', 9, 5, 1, '2026-12-14 13:59:28'),
('4623a706-cf79-4c7d-b07d-cff23fc4c150', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'E3', 'standard', 5, 3, 1, '2026-12-14 13:56:23'),
('500573c2-c4ea-459e-a800-fd85870a1129', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'E2', 'standard', 5, 2, 1, '2026-12-14 13:56:23'),
('5258852e-715e-463c-9833-1da5dde90875', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'G4', 'standard', 7, 4, 1, '2026-12-14 13:59:28'),
('569415d9-46dc-4d1a-87e6-e240aa522ee5', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'J2', 'standard', 10, 2, 1, '2026-12-14 13:59:28'),
('5a8ce5f0-77c4-4455-a42a-63f05eb4479c', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'A4', 'standard', 1, 4, 1, '2026-12-14 13:56:23'),
('5f2cb8c7-6786-4e92-a751-7a03c53e69ed', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'H5', 'standard', 8, 5, 1, '2026-12-14 13:59:28'),
('5f38f5a0-2a45-4d10-9675-547245a70ad0', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'H1', 'standard', 8, 1, 1, '2026-12-14 13:59:28'),
('6536d9ba-19e0-435f-bf5d-1e7450bb9c62', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'G5', 'standard', 7, 5, 1, '2026-12-14 13:59:28'),
('694fb107-845d-4f5c-9919-99ba4a45b68a', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'C3', 'standard', 3, 3, 1, '2026-12-14 13:56:23'),
('6bd9385b-3ec7-4b3f-b1aa-59c7a1ec80c1', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'B3', 'standard', 2, 3, 1, '2026-12-14 13:56:23'),
('6f0c2652-6edc-46ea-b05f-393d590fcd94', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'C4', 'standard', 3, 4, 1, '2026-12-14 13:56:23'),
('7bea49d6-6afb-4957-84af-5c16b61e328b', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'B4', 'standard', 2, 4, 1, '2026-12-14 13:56:23'),
('862bf8ef-1b3a-4fcf-8eb8-26d798d82e5d', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'G1', 'standard', 7, 1, 1, '2026-12-14 13:59:28'),
('8d7f4a75-b6c5-4631-8e2d-42a74730c32c', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'D1', 'standard', 4, 1, 1, '2026-12-14 13:56:23'),
('8e15ecf6-6201-457d-82ee-db960af5d4aa', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'I3', 'standard', 9, 3, 1, '2026-12-14 13:59:28'),
('92299a01-ce4e-416c-90a3-7cdd8d265bcb', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'E1', 'standard', 5, 1, 1, '2026-12-14 13:56:23'),
('93938d99-4083-4e95-8a32-b501627fd84e', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'B2', 'standard', 2, 2, 1, '2026-12-14 13:56:23'),
('9882d2ed-f9ac-42b6-ae40-b1e2978d68df', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'H2', 'standard', 8, 2, 1, '2026-12-14 13:59:28'),
('a20ef2f2-3b43-4a64-9f0c-60554cf62033', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'E4', 'standard', 5, 4, 1, '2026-12-14 13:56:23'),
('a63bfbd7-0cfd-4076-b8c6-046b468d9df8', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'F4', 'standard', 6, 4, 1, '2026-12-14 13:59:28'),
('b203c872-c7ae-4c21-b69e-2b27f7a1acd1', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'I4', 'standard', 9, 4, 1, '2026-12-14 13:59:28'),
('c252612f-b8cf-4589-bb28-01560e5234f9', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'I6', 'standard', 9, 6, 1, '2026-12-14 13:59:28'),
('c6b34317-dc89-4d37-b7ec-4b25ba85f7f3', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'F2', 'standard', 6, 2, 1, '2026-12-14 13:59:28'),
('cb6305a6-3d48-4e2b-86b2-55454e93d8da', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'A1', 'standard', 1, 1, 1, '2026-12-14 13:56:23'),
('cc28c286-0a79-469c-86f7-ebe1e47583d7', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'F5', 'standard', 6, 5, 1, '2026-12-14 13:59:28'),
('cdd7200e-a267-449b-90e2-5f469902c3e5', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'G3', 'standard', 7, 3, 1, '2026-12-14 13:59:28'),
('d054aa4d-f7ba-4136-abf6-9c6a6b9a7d10', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'I2', 'standard', 9, 2, 1, '2026-12-14 13:59:28'),
('d062e9b9-f7c8-43b3-b3ea-0ee24acf9efa', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'A3', 'standard', 1, 3, 1, '2026-12-14 13:56:23'),
('d1037fee-e461-48ba-b56f-5cd254b0027c', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'J3', 'standard', 10, 3, 1, '2026-12-14 13:59:28'),
('d34c41eb-1485-43c5-b69e-cc50e060f734', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'G6', 'standard', 7, 6, 1, '2026-12-14 13:59:28'),
('d377f1e2-bad2-4e27-b608-4b30fb1ac58b', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'A2', 'standard', 1, 2, 1, '2026-12-14 13:56:23'),
('d66543c4-1d8e-4e6e-9f2f-9adbbe6dbe30', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'C1', 'standard', 3, 1, 1, '2026-12-14 13:56:23'),
('dbfcca6f-d35b-4cab-bcba-a840f9843481', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'J6', 'standard', 10, 6, 1, '2026-12-14 13:59:28'),
('dc44a9dd-2545-4212-b180-851c7958a35d', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'D3', 'standard', 4, 3, 1, '2026-12-14 13:56:23'),
('e574f1bc-ffab-47e5-b63f-5588b2b4003e', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'H6', 'standard', 8, 6, 1, '2026-12-14 13:59:28'),
('edf367a2-c654-4b3b-a07c-4a7dfc8defac', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'H3', 'standard', 8, 3, 1, '2026-12-14 13:59:28'),
('efbfc4de-af0a-49e6-9a36-905dd27dc0b3', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'J5', 'standard', 10, 5, 1, '2026-12-14 13:59:28'),
('f04ed0a7-05c3-4a5e-bc8c-0ec5ba31085b', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'J4', 'standard', 10, 4, 1, '2026-12-14 13:59:28'),
('f3575ab1-42fc-4623-9f23-de9888200948', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'F3', 'standard', 6, 3, 1, '2026-12-14 13:59:28'),
('f76a14f7-6ad2-4590-88f3-4ac0e27bb7f1', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'D2', 'standard', 4, 2, 1, '2026-12-14 13:56:23'),
('fdb41a96-fa08-4f7e-97b3-21f2213b6107', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'C2', 'standard', 3, 2, 1, '2026-12-14 13:56:23');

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
('05257731-5731-40c2-b301-baccba107bcd', 'Test Agency Manager', '0780000000', 'manager@example.com', 'scrypt$32768$8$1$QI8DImmo8NOvyP4uT8j_kw$qk_Xd25YkWJ4G3dzSKI8zAr-K1l-jvoy1lWwevQqrS4TWqIlGozjOf0-TqHfBiWkCj3VgA-G2MexmbiBg_-pdw', 'active', NULL, NULL, '2026-12-14 15:00:12', '2026-12-14 12:57:32', '2026-12-14 13:00:12'),
('2b5674f6-1edf-443e-b6d6-5f295661b339', 'BTSE Seleman', '0795601609', 'btseleman@gmail.com', 'scrypt$32768$8$1$KZXmiUWK6hVHhvzioKukgw$PZSmKbKiauz-YVwU8t3K22vh69JStAg3PlCFMzjGXUJgqF5H6ng82pRFL0oBut7Z2lV1PV37U03BE7i2C_xUEA', 'active', NULL, NULL, '2026-12-14 14:20:34', '2026-12-14 11:32:30', '2026-12-14 12:20:34');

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
(2, '05257731-5731-40c2-b301-baccba107bcd', 2, '2b5674f6-1edf-443e-b6d6-5f295661b339', '2026-12-14 12:57:32');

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
('115ce36a-2bb1-4baa-b371-c9c318aadef6', '2b5674f6-1edf-443e-b6d6-5f295661b339', 'fdd7dbf1058766275b37d43fdd62e1a952f764840fc5cffc6a132b15e730dc85', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 13:57:34', '2026-12-14 14:12:53', '2026-12-14 11:57:34'),
('1c4e52c3-6074-4671-8ce5-1568611a66b7', '2b5674f6-1edf-443e-b6d6-5f295661b339', '206ee945feccdec5bca34bd818ddc80025036807324eb0ffb4160e91784b57ee', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 13:56:47', '2026-12-14 14:12:53', '2026-12-14 11:56:47'),
('257f72dc-e21b-4284-961a-7c443475def5', '2b5674f6-1edf-443e-b6d6-5f295661b339', 'c74f7657cbd9acb8b194325dbccfad72f21bfe097cec8a194927bbdc516cbcb0', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:18:32', NULL, '2026-12-14 12:18:32'),
('303752c2-2766-42b7-80d9-acb378d3fe1b', '2b5674f6-1edf-443e-b6d6-5f295661b339', 'b87e649e6c3fffe3de248bb1d3990d20a739ce43412d49d6e2c0e17049a12e85', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:01:19', '2026-12-14 14:12:53', '2026-12-14 12:01:19'),
('392122d9-108c-48dd-b296-7a7626c53b93', '2b5674f6-1edf-443e-b6d6-5f295661b339', '8455541eac15ef855ae94903629c0cf847c1b7a1902ad0cbb10082594e4e6b96', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:13:21', NULL, '2026-12-14 12:13:21'),
('40aa3194-6db4-4db5-8f99-f5d73d7ed41a', '2b5674f6-1edf-443e-b6d6-5f295661b339', '35b575c8f6e5d9c00efab229e2d881d5766623cb27201ccbbe7b54fd97d8934b', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:07:58', '2026-12-14 14:12:53', '2026-12-14 12:07:58'),
('60c48251-262b-4702-9705-930eed74fbfd', '2b5674f6-1edf-443e-b6d6-5f295661b339', 'd4bb816733d4dc28cd586aceb8885c67e35ac2e87b86c191eaba56b9f2d6eed2', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:02:00', '2026-12-14 14:12:53', '2026-12-14 12:02:00'),
('6e5a20f1-54fa-4a62-97a0-fc5c1761899e', '2b5674f6-1edf-443e-b6d6-5f295661b339', '6c80e9a56d7445109a4ca01120d1e27cd96b9d20b9cfc25a8451ec8976f42c4d', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 13:55:55', '2026-12-14 14:12:53', '2026-12-14 11:55:55'),
('75b53b6f-4996-4552-ba70-25c0f745c3e4', '2b5674f6-1edf-443e-b6d6-5f295661b339', 'f8f0913b26ce940a7ae49ed987eae1ce741a2e2147e2d9b1fc8d4c7e8141af0f', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 13:59:09', '2026-12-14 14:12:53', '2026-12-14 11:59:09'),
('7e62bd84-60fe-40dc-9676-1c4f0c899b15', '2b5674f6-1edf-443e-b6d6-5f295661b339', '5f3e4754d4444e9ac187e8a0298a2a4e8125af7ae6420d1f2d5d4c3a6afffd26', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:03:17', '2026-12-14 14:12:53', '2026-12-14 12:03:17'),
('903e5dab-23b0-4db9-8b7d-5f52a77499ef', '2b5674f6-1edf-443e-b6d6-5f295661b339', '11f36e80185c50e22a6a21b0feebf2f69e0b50a45370a189a289dbd3da02d958', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 13:54:07', '2026-12-14 14:12:53', '2026-12-14 11:54:07'),
('968b9ce3-b331-4262-b909-a08dd6bf3112', '05257731-5731-40c2-b301-baccba107bcd', '15031ec9a15f7611ec922ded67f7df42b9ebd9db589e577956365b54ce04ef47', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0', '2026-12-21 15:00:12', NULL, '2026-12-14 13:00:12'),
('a2e2f722-002b-4e23-81b2-9a853fe51a63', '2b5674f6-1edf-443e-b6d6-5f295661b339', '3ec06ce3e0628af590c677f705b0644f257fb8c37463f4f350ff488d9b1d9767', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:01:44', '2026-12-14 14:12:53', '2026-12-14 12:01:44'),
('a3d3017f-336b-4f67-af90-77caa8c1c50e', '2b5674f6-1edf-443e-b6d6-5f295661b339', '55088cd17185a16b5aba49628b5763f1a9ebec7fd4c02b9eece1837fcfb04fa7', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:05:01', '2026-12-14 14:12:53', '2026-12-14 12:05:01'),
('aede1f05-4bf4-463d-9f36-2909f076b8e5', '2b5674f6-1edf-443e-b6d6-5f295661b339', '19cb4bc566fce6ce20daa826aa90fa3142c300b91e3369b72e09cb509d19c785', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:20:34', NULL, '2026-12-14 12:20:34');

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
  ADD KEY `fk_routes_created_by` (`created_by`);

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
-- Indexes for table `trip_seats`
--
ALTER TABLE `trip_seats`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_trip_seats_trip_bus_seat` (`trip_id`,`bus_seat_id`),
  ADD KEY `idx_trip_seats_trip_status` (`trip_id`,`status`),
  ADD KEY `fk_trip_seats_bus_seat` (`bus_seat_id`);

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
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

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
