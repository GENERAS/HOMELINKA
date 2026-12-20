export type ProvinceOption = {
  code: number;
  name: string;
};

export type DistrictOption = {
  code: number;
  name: string;
  provinceCode: number;
  provinceName: string;
};

export type SectorOption = {
  code: string;
  name: string;
  districtCode: number;
  districtName: string;
};

export type CellOption = {
  code: number;
  name: string;
  sectorCode: string;
  sectorName: string;
};

export type VillageOption = {
  code: number;
  name: string;
  cellCode: number;
  cellName: string;
};

export type ResolvedLocation = {
  provinceCode: number;
  provinceName: string;
  districtCode: number;
  districtName: string;
  sectorCode: string;
  sectorName: string;
  cellCode: number;
  cellName: string;
  villageCode: number;
  villageName: string;
};
