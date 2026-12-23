#!/bin/bash
# Recrea una base local de pruebas (nuvia_prueba o la que se indique con prefijo nuvia_prueba). Nunca apunta a la real.
B=${1:-nuvia_prueba}; [[ $B == nuvia_prueba* ]] || exit 1
M="mariadb -S /var/tmp/nuviadb/s.sock -uroot"; $M -e "drop database if exists $B; create database $B character set utf8mb4"; $M $B < "$(dirname "$0")/../app/esquema.sql"; for v in 2 3 4 5 6 7 8 9; do $M $B < "$(dirname "$0")/../app/esquema-$v.sql"; done
