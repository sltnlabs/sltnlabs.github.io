/* An invented rental company in Riyadh, with the usual mess: short names, missing links, a log table, Arabic comments. */
var SAMPLE = `-- Dar Alwaha Rentals (invented)
CREATE TABLE tbl_tnt_mst (
  tnt_id INT PRIMARY KEY, full_nm NVARCHAR(120), iqama_no VARCHAR(10), mob_no VARCHAR(15), email VARCHAR(80),
  nationality VARCHAR(40), created_at DATETIME
);
CREATE TABLE tbl_bldg (bldg_id INT PRIMARY KEY, bldg_nm NVARCHAR(80), city_cd CHAR(3), district NVARCHAR(60), CONSTRAINT fk_city FOREIGN KEY (city_cd) REFERENCES lkp_city(city_cd));
CREATE TABLE lkp_city (city_cd CHAR(3) PRIMARY KEY, city_nm NVARCHAR(40));
CREATE TABLE tbl_unit (unit_id INT PRIMARY KEY, bldg_id INT, unit_no VARCHAR(8), unit_type VARCHAR(10), rooms INT, annual_rent DECIMAL(12,2));
CREATE TABLE lease_ctr (
  ctr_no VARCHAR(12) PRIMARY KEY, tnt_id INT, unit_id INT, strt_dt DATE, end_dt DATE, rent_amt DECIMAL(12,2), dep_amt DECIMAL(12,2), ctr_stat CHAR(1), agent_id INT
);
CREATE TABLE pmt_trx (trx_id BIGINT PRIMARY KEY, ctr_no VARCHAR(12), due_dt DATE, pmt_dt DATE, amt DECIMAL(12,2), vat_amt DECIMAL(12,2), pmt_type VARCHAR(5), x1 VARCHAR(20));
CREATE TABLE maint_req (req_id INT PRIMARY KEY, unit_id INT, tnt_id INT, req_dt DATE, descr NVARCHAR(400), stat VARCHAR(10), cost_amt DECIMAL(10,2), assigned_emp_id INT);
CREATE TABLE emp (emp_id INT PRIMARY KEY, emp_nm NVARCHAR(100), job_title NVARCHAR(60), sal DECIMAL(10,2), branch_id INT);
CREATE TABLE unit_amenity (unit_id INT, amenity_id INT, PRIMARY KEY (unit_id, amenity_id));
CREATE TABLE amenity (amenity_id INT PRIMARY KEY, amenity_nm NVARCHAR(40));
CREATE TABLE audit_log (log_id BIGINT PRIMARY KEY, usr VARCHAR(40), msg TEXT);
COMMENT ON TABLE lease_ctr IS 'عقد إيجار بين الشركة والمستأجر';
COMMENT ON COLUMN tbl_tnt_mst.iqama_no IS 'رقم الهوية أو الإقامة';
`;
if (typeof module !== "undefined") module.exports = SAMPLE;
