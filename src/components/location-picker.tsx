"use client";

import { useEffect, useState } from "react";

import type {
  CellOption,
  DistrictOption,
  ProvinceOption,
  SectorOption,
  VillageOption,
} from "@/lib/locations-types";

export function LocationPicker({
  fieldClass,
  labelClass,
  defaults,
}: {
  fieldClass: string;
  labelClass: string;
  defaults?: {
    provinceCode?: string;
    districtCode?: string;
    sectorCode?: string;
    cellCode?: string;
    villageCode?: string;
  };
}) {
  const [provinces, setProvinces] = useState<ProvinceOption[]>([]);
  const [districts, setDistricts] = useState<DistrictOption[]>([]);
  const [sectors, setSectors] = useState<SectorOption[]>([]);
  const [cells, setCells] = useState<CellOption[]>([]);
  const [villages, setVillages] = useState<VillageOption[]>([]);

  const [province, setProvince] = useState(defaults?.provinceCode ?? "");
  const [district, setDistrict] = useState(defaults?.districtCode ?? "");
  const [sector, setSector] = useState(defaults?.sectorCode ?? "");
  const [cell, setCell] = useState(defaults?.cellCode ?? "");
  const [village, setVillage] = useState(defaults?.villageCode ?? "");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/locations/provinces")
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setProvinces(json.data ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!province) return;
    let cancelled = false;
    fetch(`/api/locations/districts?province=${province}`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setDistricts(json.data ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [province]);

  useEffect(() => {
    if (!district) return;
    let cancelled = false;
    fetch(`/api/locations/sectors?district=${district}`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setSectors(json.data ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [district]);

  useEffect(() => {
    if (!sector) return;
    let cancelled = false;
    fetch(`/api/locations/cells?sector=${sector}`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setCells(json.data ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [sector]);

  useEffect(() => {
    if (!cell) return;
    let cancelled = false;
    fetch(`/api/locations/villages?cell=${cell}`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setVillages(json.data ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cell]);

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div>
        <label className={labelClass} htmlFor="provinceCode">
          Province
        </label>
        <select
          id="provinceCode"
          name="provinceCode"
          required
          value={province}
          onChange={(e) => {
            setProvince(e.target.value);
            setDistrict("");
            setSector("");
            setCell("");
            setVillage("");
            setDistricts([]);
            setSectors([]);
            setCells([]);
            setVillages([]);
          }}
          className={fieldClass}
        >
          <option value="">Select province</option>
          {provinces.map((p) => (
            <option key={p.code} value={p.code}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClass} htmlFor="districtCode">
          District
        </label>
        <select
          id="districtCode"
          name="districtCode"
          required
          value={district}
          onChange={(e) => {
            setDistrict(e.target.value);
            setSector("");
            setCell("");
            setVillage("");
            setSectors([]);
            setCells([]);
            setVillages([]);
          }}
          disabled={!province}
          className={fieldClass}
        >
          <option value="">
            {province ? "Select district" : "Choose province first"}
          </option>
          {districts.map((d) => (
            <option key={d.code} value={d.code}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClass} htmlFor="sectorCode">
          Sector
        </label>
        <select
          id="sectorCode"
          name="sectorCode"
          required
          value={sector}
          onChange={(e) => {
            setSector(e.target.value);
            setCell("");
            setVillage("");
            setCells([]);
            setVillages([]);
          }}
          disabled={!district}
          className={fieldClass}
        >
          <option value="">
            {district ? "Select sector" : "Choose district first"}
          </option>
          {sectors.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClass} htmlFor="cellCode">
          Cell
        </label>
        <select
          id="cellCode"
          name="cellCode"
          required
          value={cell}
          onChange={(e) => {
            setCell(e.target.value);
            setVillage("");
            setVillages([]);
          }}
          disabled={!sector}
          className={fieldClass}
        >
          <option value="">
            {sector ? "Select cell" : "Choose sector first"}
          </option>
          {cells.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClass} htmlFor="villageCode">
          Village
        </label>
        <select
          id="villageCode"
          name="villageCode"
          required
          value={village}
          onChange={(e) => setVillage(e.target.value)}
          disabled={!cell}
          className={fieldClass}
        >
          <option value="">
            {cell ? "Select village" : "Choose cell first"}
          </option>
          {villages.map((v) => (
            <option key={v.code} value={v.code}>
              {v.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
